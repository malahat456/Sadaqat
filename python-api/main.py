import os
import re
import json
import time
import joblib
import urllib.parse
import urllib.request
import feedparser
import datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="VerifyMe ML API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["POST"],
    allow_headers=["Content-Type"],
)

BASE_DIR          = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH        = os.path.join(BASE_DIR, "model", "fake_news_model.pkl")
ENCODER_PATH      = os.path.join(BASE_DIR, "model", "label_encoder.pkl")
DISTILBERT_PATH   = os.path.join(BASE_DIR, "model", "distilbert")

# ─── Model loading: DistilBERT if available, else TF-IDF + LogReg ─────────────
USE_BERT = False
if os.path.exists(DISTILBERT_PATH):
    try:
        import torch
        from transformers import AutoTokenizer, AutoModelForSequenceClassification
        from transformers import logging as _hf_logging
        _hf_logging.set_verbosity_error()   # suppress weight-loading progress bar
        bert_tokenizer = AutoTokenizer.from_pretrained(DISTILBERT_PATH)
        bert_model     = AutoModelForSequenceClassification.from_pretrained(DISTILBERT_PATH)
        bert_model.eval()
        label_encoder  = joblib.load(ENCODER_PATH)
        id2label       = bert_model.config.id2label
        USE_BERT       = True
        print("DistilBERT model loaded — using transformer inference.")
    except Exception as e:
        print(f"DistilBERT load failed ({e}), falling back to TF-IDF.")

if not USE_BERT:
    try:
        model         = joblib.load(MODEL_PATH)
        label_encoder = joblib.load(ENCODER_PATH)
        print("TF-IDF + LogReg model loaded.")
    except FileNotFoundError:
        raise RuntimeError("No model found. Run training/phae2_model_training.py first.")

# ─── spaCy ────────────────────────────────────────────────────────────────────
try:
    import spacy
    nlp = spacy.load("en_core_web_sm")
    NER_AVAILABLE = True
    print("spaCy loaded — NER + lemmatization enabled.")
except Exception:
    NER_AVAILABLE = False
    print("spaCy not available.")

# ─── Wikipedia API ────────────────────────────────────────────────────────────
try:
    import wikipediaapi
    _wiki = wikipediaapi.Wikipedia(
        user_agent="VerifyMe-FakeNewsDetector/1.0",
        language="en"
    )
    WIKI_AVAILABLE = True
    print("Wikipedia API loaded.")
except Exception:
    WIKI_AVAILABLE = False
    print("wikipedia-api not available — install with: pip install wikipedia-api")


# ─── Abbreviation expansion ───────────────────────────────────────────────────
ABBR_MAP = {
    "pm":   "prime minister",
    "cm":   "chief minister",
    "cj":   "chief justice",
    "dg":   "director general",
    "igp":  "inspector general",
    "sc":   "supreme court",
    "pml":  "pml",
    "pti":  "pti",
    "ppp":  "ppp",
}

def expand_abbreviations(text: str) -> str:
    tokens = text.split()
    return " ".join(ABBR_MAP.get(re.sub(r'[^a-zA-Z]', '', t.lower()), t) for t in tokens)


# ─── Claim word sets ──────────────────────────────────────────────────────────
DEATH_WORDS = {
    "dead", "died", "death", "killed", "assassinated", "murdered",
    "passed", "funeral", "buried", "martyred", "deceased", "expired",
    "shot", "executed", "hanged", "slain", "perished"
}

ARREST_WORDS = {
    "arrested", "jailed", "imprisoned", "detained", "convicted",
    "sentenced", "captured", "jail", "prison", "custody",
    "incarcerated", "remand", "lockup", "booked", "indicted", "nabbed", "charged"
}

RESIGN_WORDS = {
    "resigned", "resign", "quit", "stepped", "removed", "fired",
    "ousted", "dismissed", "sacked", "expelled", "impeached", "deposed", "toppled"
}

NEGATIVE_CLAIM_WORDS = DEATH_WORDS | ARREST_WORDS | RESIGN_WORDS | {
    "banned", "fled", "missing", "disappeared", "hospitalized"
}

TEAM_CLAIM_WORDS = {
    "captain", "plays", "played", "player", "represents", "represent", "represented",
    "squad", "member", "selected", "appointed", "skipper", "captained",
}

WIN_CLAIM_WORDS = {
    "won", "wins", "win", "champion", "champions", "championship",
    "victory", "victorious", "clinched", "triumph", "lifted", "unbeaten",
    "title", "qualified", "qualify"
}

LOSS_CLAIM_WORDS = {
    "lost", "loses", "lose", "eliminated", "knocked", "crashed",
    "crash", "exited", "beaten", "failed", "fell", "exit",
    "disqualified", "relegated", "dropped", "defeated", "conceded"
}

COUNTRY_WORDS = {
    "pakistan", "india", "china", "america", "england", "australia",
    "bangladesh", "afghanistan", "srilanka", "nepal", "bhutan"
}

# Used only for _NOT_NAMES auto-expansion — NOT for fact-checking decisions.
# Fact-checking uses _headlines_show_activity() (spaCy POS) instead.
ACTIVE_WORDS = {
    "returns", "meets", "visits", "announces", "says", "speaks",
    "launches", "wins", "leads", "joins", "attends", "chairs",
    "addresses", "holds", "signs", "calls", "urges", "vows",
    "arrives", "releases", "confirms", "denies", "rejects",
    "approves", "pledges", "warns", "seeks", "files",
    "petitions", "demands", "proposes", "inaugurates",
    "appointed", "sworn", "elected", "named",
}

# Too generic to be a useful Google News search term
GENERIC_SEARCH_WORDS = {
    "is", "are", "was", "were", "the", "a", "an", "and", "or", "but",
    "in", "on", "at", "to", "for", "of", "with", "by", "did", "do",
    "does", "has", "have", "had", "will", "can", "he", "she", "it",
    "they", "we", "you", "his", "her", "this", "that", "from", "into",
    "about", "which", "when", "where", "what", "who", "why", "how",
    "also", "just", "still", "even", "than", "their", "them", "then",
    "pakistan", "india", "china", "america", "world", "country",
    "government", "people", "today", "yesterday", "news", "latest",
    "after", "before", "since", "there", "been", "being", "would",
    "could", "should", "minister", "prime", "chief",
}


# ─── Wikipedia fact lookup ───────────────────────────────────────────────────
def wikipedia_lookup(name: str) -> dict:
    if not WIKI_AVAILABLE or not name or len(name) < 4:
        return {}
    try:
        page = _wiki.page(name)
        if not page.exists():
            return {}
        raw_summary = page.summary[:4000]
        summary = raw_summary.encode("ascii", "ignore").decode().lower()
        if "may refer to" in summary or "disambiguation" in summary[:100]:
            return {}
        result  = {"summary": summary}

        death_markers = ["died", "(died", "death", "assassinated",
                         "was killed", "was executed", "was hanged", "was shot dead",
                         "passed away", "deceased", "obituary", "1926  8 september"]
        if any(m in summary for m in death_markers):
            result["alive"] = False
        else:
            result["alive"] = True

        is_current_pm = ("has served as" in summary and "prime minister" in summary)
        is_former_pm  = not is_current_pm and (
            ("served as" in summary and "prime minister" in summary) or
            ("former" in summary and "prime minister" in summary) or
            "ex-prime minister" in summary or
            "ex prime minister" in summary or
            "was prime minister" in summary or
            "was the prime minister" in summary
        )
        if is_current_pm:
            result["role"] = "prime minister"
        elif is_former_pm:
            result["role"] = "former prime minister"
        elif "prime minister" in summary or "premier of" in summary:
            result["role"] = "prime minister"
        elif "chief minister" in summary:
            result["role"] = "chief minister"
        elif "president of pakistan" in summary or "president of india" in summary:
            result["role"] = "president"
        elif "opposition leader" in summary:
            result["role"] = "opposition leader"

        if "imprisoned" in summary or "in prison" in summary or "in jail" in summary \
                or "incarcerated" in summary or "convicted" in summary:
            result["status"] = "imprisoned"

        fmt_roles = _parse_wiki_cricket_captain_by_format(summary)
        if any(v != "none" for v in fmt_roles.values()):
            result["cricket_captain_by_format"] = fmt_roles
            if any(v == "current" for v in fmt_roles.values()):
                result["national_cricket_captain"] = "current"
            elif any(v == "former" for v in fmt_roles.values()):
                result["national_cricket_captain"] = "former"
        elif ("national cricket team" in summary or "pakistan cricket team" in summary) and "captain" in summary:
            if "has served as captain" in summary:
                result["national_cricket_captain"] = "current"
            elif "former captain" in summary or "ex-captain" in summary:
                result["national_cricket_captain"] = "former"

        return result
    except Exception:
        return {}


# ─── Fact-check cache (stable verdict for identical claims) ───────────────────
_FACT_CACHE: dict[str, tuple[float, list, str]] = {}
FACT_CACHE_TTL_SEC = 7 * 24 * 3600  # 7 days
_FACT_CACHE_MAX = 500


def _normalize_claim_key(text: str) -> str:
    expanded = expand_abbreviations(text.strip().lower())
    cleaned  = re.sub(r"[^a-z0-9\s]", " ", expanded)
    # v3 — generalized stabilized RSS for all claim categories
    return "v3:" + " ".join(cleaned.split())


def _fact_cache_get(key: str):
    entry = _FACT_CACHE.get(key)
    if not entry:
        return None
    expires, sources, verdict = entry
    if time.time() > expires:
        _FACT_CACHE.pop(key, None)
        return None
    return sources, verdict


def _fact_cache_set(key: str, sources: list, verdict: str) -> None:
    if len(_FACT_CACHE) >= _FACT_CACHE_MAX:
        oldest = min(_FACT_CACHE, key=lambda k: _FACT_CACHE[k][0])
        _FACT_CACHE.pop(oldest, None)
    _FACT_CACHE[key] = (time.time() + FACT_CACHE_TTL_SEC, sources, verdict)


NATIONAL_CRICKET_COUNTRIES = {
    "pakistan", "india", "england", "australia", "bangladesh",
    "sri", "lanka", "srilanka", "newzealand", "zealand", "westindies",
    "west", "indies", "afghanistan", "south", "africa", "southafrica",
    "zimbabwe", "ireland", "scotland", "netherlands",
}

CRICKET_FORMAT_HEADLINE_TOKENS = {
    "odi":  ("odi", "one-day", "one day", "one day international", "50-over", "50 over"),
    "test": ("test", "test match", "test cricket", "test team", "red-ball", "red ball"),
    "t20":  ("t20", "twenty20", "twenty-20", "twenty 20", "t-20"),
}


def extract_cricket_format(claim: str, claim_words: set) -> str:
    claim_lower = claim.lower()
    if "odi" in claim_words or "one day" in claim_lower or "one-day" in claim_lower:
        return "odi"
    if "t20" in claim_words or "twenty20" in claim_lower or "twenty-20" in claim_lower:
        return "t20"
    if re.search(r"\btests?\b", claim_lower) and (
        "team" in claim_words or "cricket" in claim_words
        or claim_words & NATIONAL_CRICKET_COUNTRIES or "match" in claim_words
    ):
        return "test"
    return ""


def _sentence_mentions_format(sentence: str, fmt: str) -> bool:
    sl = sentence.lower()
    if fmt == "odi":
        return bool(
            re.search(r"\bodi\b", sl)
            or "one-day" in sl or "one day" in sl
            or "one day international" in sl
        )
    if fmt == "test":
        return bool(re.search(r"\btests?\b", sl) or "test match" in sl or "red-ball" in sl)
    if fmt == "t20":
        return bool(re.search(r"\bt20\b", sl) or "twenty20" in sl or "twenty-20" in sl)
    return False


def _captain_status_from_snippet(snippet: str, year: int) -> str:
    sn = snippet.lower()
    if "captain" not in sn and "captained" not in sn:
        return "none"

    former_markers = (
        "former captain", "ex-captain", "ex captain", "stepped down",
        "stepping down", "resigned as", "quit as", "removed as",
        "replaced as", "axed as", "sacked as", "no longer captain",
        "ends captaincy", "end of captaincy", "deposed as",
    )
    if any(m in sn for m in former_markers):
        return "former"

    yr = re.search(r"from\s+(\d{4})\s+to\s+(\d{4})", sn)
    if yr:
        end_y = int(yr.group(2))
        if end_y < year:
            return "former"
        if end_y >= year and ("captain" in sn or "captained" in sn):
            return "current"
        if end_y == year and any(m in sn for m in ("former", "stepped", "resigned", "replaced")):
            return "former"

    if "has served as captain" in sn or "is the captain" in sn or "currently captain" in sn:
        return "current"
    if re.search(r"\bwas\s+(?:the\s+)?captain\b", sn) or "served as captain" in sn:
        return "former"
    if "captained" in sn and not yr:
        return "former"
    if re.search(r"\bappointed\s+captain\b", sn) or "named captain" in sn:
        return "current"
    return "none"


def _parse_wiki_cricket_captain_by_format(summary: str) -> dict:
    roles = {"odi": "none", "test": "none", "t20": "none"}
    if not summary:
        return roles

    year       = datetime.datetime.now().year
    sentences  = re.split(r"[.!?]\s+", summary.lower())

    for fmt in ("odi", "test", "t20"):
        best = "none"
        for sent in sentences:
            if not _sentence_mentions_format(sent, fmt):
                continue
            st = _captain_status_from_snippet(sent, year)
            if st == "current":
                best = "current"
                break
            if st == "former" and best != "current":
                best = "former"

        if best == "none":
            if fmt == "test":
                m = re.search(
                    r"captain(?:ed|ing)?\s+.*?\btest\b.*?(?:match(?:es)?)?",
                    summary.lower(),
                )
            elif fmt == "odi":
                m = re.search(
                    r"(?:\bodi\b|one[- ]day).*?captain|captain(?:ed|ing)?\s+.*?\bodi\b",
                    summary.lower(),
                )
            else:
                m = re.search(
                    r"(?:\bt20\b|twenty[- ]?20).*?captain|captain(?:ed|ing)?\s+.*?\bt20\b",
                    summary.lower(),
                )
            if m:
                best = _captain_status_from_snippet(m.group(0), year)

        roles[fmt] = best

    return roles


def _claim_is_present_tense_captain(claim_words: set) -> bool:
    past = {"was", "were", "had", "former", "ex", "previously", "earlier", "once"}
    return not (claim_words & past)


def _national_cricket_captain_check(
    person: str,
    fmt: str,
    wiki_data: dict,
    entities: list,
    claim: str,
    claim_words: set,
) -> tuple[list, str]:
    present = _claim_is_present_tense_captain(claim_words)
    wiki_p  = (
        wiki_data.get(person)
        or wiki_data.get(person.title())
        or wikipedia_lookup(person.title())
    )
    roles = wiki_p.get("cricket_captain_by_format")
    if not roles and wiki_p.get("summary"):
        roles = _parse_wiki_cricket_captain_by_format(wiki_p["summary"])
    if not roles:
        roles = {"odi": "none", "test": "none", "t20": "none"}

    status = roles.get(fmt, "none")
    country = "Pakistan"
    for c in NATIONAL_CRICKET_COUNTRIES:
        if c in claim_words:
            country = c.title()
            break

    sources, hl_verdict = stabilized_rss_captain_search(person, fmt, country)

    # Wikipedia is primary; RSS only overrides with a clear multi-headline signal.
    if status == "none":
        if hl_verdict == "supported":
            return sources, "supported"
        return sources, "contradicted"

    if status == "current":
        if present:
            if hl_verdict == "contradicted":
                return sources, "contradicted"
            return sources, "supported"
        return sources, "supported"

    if status == "former":
        if present:
            if hl_verdict == "supported":
                return sources, "supported"
            return sources, "contradicted"
        return sources, "supported"

    if hl_verdict in ("supported", "contradicted"):
        return sources, hl_verdict
    return sources, "unverified"


def _is_national_format_captain_claim(claim_words: set, claim: str) -> tuple[str, bool]:
    fmt = extract_cricket_format(claim, claim_words)
    if not fmt:
        return "", False
    if "captain" not in claim_words and "skipper" not in claim_words:
        return "", False
    if claim_words & NATIONAL_CRICKET_COUNTRIES or "national" in claim_words:
        return fmt, True
    if "cricket" in claim_words and re.search(
        r"\b(pakistan|india|england|australia|bangladesh)\b.*\b(odi|test|t20)\b",
        claim.lower(),
    ):
        return fmt, True
    return "", False


# ─── Cricket league → Wikipedia season page mapping ──────────────────────────
LEAGUE_WIKI_MAP = {
    "psl":                      "Pakistan Super League",
    "pakistan super league":    "Pakistan Super League",
    "ipl":                      "Indian Premier League",
    "indian premier league":    "Indian Premier League",
    "bbl":                      "Big Bash League",
    "big bash league":          "Big Bash League",
    "big bash":                 "Big Bash League",
    "cpl":                      "Caribbean Premier League",
    "caribbean premier league": "Caribbean Premier League",
    "t10":                      "Abu Dhabi T10",
    "abu dhabi t10":            "Abu Dhabi T10",
    "sa20":                     "SA20",
    "lpl":                      "Lanka Premier League",
    "lanka premier league":     "Lanka Premier League",
    "hundred":                  "The Hundred",
}

def detect_league(claim_lower: str) -> str:
    for key, val in LEAGUE_WIKI_MAP.items():
        if key in claim_lower:
            return val
    return ""


# ─── Known cricket team full names (for claim scanning) ──────────────────────
KNOWN_CRICKET_TEAMS = [
    # PSL
    "Peshawar Zalmi", "Islamabad United", "Karachi Kings",
    "Lahore Qalandars", "Quetta Gladiators", "Multan Sultans",
    "Hyderabad Kingsmen",
    # IPL
    "Mumbai Indians", "Chennai Super Kings", "Royal Challengers Bangalore",
    "Kolkata Knight Riders", "Delhi Capitals", "Rajasthan Royals",
    "Punjab Kings", "Lucknow Super Giants", "Gujarat Titans",
    "Sunrisers Hyderabad",
    # BBL
    "Sydney Sixers", "Melbourne Stars", "Perth Scorchers",
    "Brisbane Heat", "Adelaide Strikers", "Hobart Hurricanes",
    "Melbourne Renegades", "Sydney Thunder",
]

def find_cricket_team_in_claim(claim: str) -> str:
    claim_lower = claim.lower()
    for team in KNOWN_CRICKET_TEAMS:
        if team.lower() in claim_lower:
            return team
    return ""


def get_player_season_team(player_name: str, league_wiki: str, year: int, cand_team: str) -> str:
    """
    Fetches raw wikitext for a season page (e.g. '2018 Pakistan Super League') and
    determines whether the player was on the claimed team that season.
    Returns: 'supported' | 'contradicted' | ''
    """
    if not league_wiki or not year:
        return ""

    page_name = f"{year} {league_wiki}"
    api_url = (
        "https://en.wikipedia.org/w/api.php?"
        f"action=query&titles={urllib.parse.quote(page_name)}"
        "&prop=revisions&rvprop=content&rvslots=main&format=json"
    )
    try:
        req = urllib.request.Request(
            api_url, headers={"User-Agent": "VerifyMe-FakeNewsDetector/1.0"}
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="ignore"))

        pages     = data.get("query", {}).get("pages", {})
        page_data = next(iter(pages.values()), {})
        if "missing" in page_data:
            return ""

        revisions = page_data.get("revisions", [])
        if not revisions:
            return ""

        raw_wikitext = (
            revisions[0].get("slots", {}).get("main", {}).get("*", "")
            or revisions[0].get("*", "")
        )
        if not raw_wikitext:
            return ""

        wtext        = raw_wikitext.encode("ascii", "ignore").decode().lower()
        player_lower = player_name.lower()
        player_last  = player_name.split()[-1].lower()
        cand_team_l  = cand_team.lower()

        if cand_team_l not in wtext:
            return ""

        search_term = ""
        if player_lower in wtext:
            search_term = player_lower
        elif len(player_last) > 4 and player_last in wtext:
            search_term = player_last

        if not search_term:
            return ""  # player not in this season's article — can't determine

        headings = [
            (m.start(), m.group(1).strip())
            for m in re.finditer(r'==+\s*([^=\n]+?)\s*==+', wtext)
        ]

        _generic_section_words = {
            "match", "matches", "game", "games", "round", "stage", "group",
            "semi", "final", "finals", "qualifier", "playoff", "playoffs",
            "eliminators", "eliminator", "format", "overview", "background",
            "history", "tournament", "squads", "squad", "teams", "team",
            "statistics", "stats", "records", "standings", "points", "table",
            "awards", "award", "player", "innings", "batting", "bowling",
            "highlights", "summary", "result", "results", "report", "preview",
            "ceremony", "draft", "auction", "retained", "released", "opening",
            "bracket", "most", "runs", "wickets", "highest", "scorer",
            "league", "fixtures", "fixture", "progression", "broadcast",
            "marketing", "venues", "venue", "umpires", "umpire", "officials",
            "referees", "referee", "trophy", "prize", "money", "season",
            "controversies", "controversy", "security", "protocol", "breach",
            "tampering", "inappropriate", "gesture", "footnotes", "end",
        }

        def _is_team_section(heading: str) -> bool:
            words = re.split(r'[\s\-]+', heading.lower())
            return (
                1 <= len(words) <= 4
                and not any(w in _generic_section_words for w in words)
            )

        all_positions = [m.start() for m in re.finditer(re.escape(search_term), wtext)]
        team_words    = [w for w in cand_team_l.split() if len(w) >= 4]

        confident_other_section = None

        for idx in all_positions:
            # Proximity check: look only in the 40 chars AFTER the player name.
            # Cricket Wikipedia articles attribute players as "[[Player]] (Team)"
            # so the team appears immediately after the player.  Checking only
            # forward prevents match-scorecard opponents ("KK won the toss") that
            # appear BEFORE the player's own attribution from causing false matches.
            local_after = wtext[idx + len(search_term):idx + len(search_term) + 40]
            if cand_team_l in local_after or any(w in local_after for w in team_words):
                return "supported"

            section_before = ""
            for pos, heading in headings:
                if pos < idx:
                    section_before = heading.strip()
                else:
                    break

            if not section_before:
                continue

            team_match = cand_team_l in section_before or any(
                w in section_before for w in team_words
            )
            if team_match:
                return "supported"

            if _is_team_section(section_before) and confident_other_section is None:
                confident_other_section = section_before

        if confident_other_section and cand_team_l in wtext:
            return "contradicted"

        # ── Fallback: squad-table column detection ────────────────────────
        # Some season pages (e.g. 2016 PSL) list all team squads in one
        # wikitable where teams are column headers (! [[Team Name]]) and
        # players fill each |valign=top| separated column.  Heading-based
        # search fails here because the only section heading is "squads"
        # (generic), not the individual team name.  We resolve by finding
        # which column cell contains the player and matching its column index
        # to the ordered team headers extracted from the same table.
        vt_positions = [m.start() for m in re.finditer(r'\|valign=top\|', wtext)]
        for p_idx, vt_pos in enumerate(vt_positions):
            end_pos = (vt_positions[p_idx + 1]
                       if p_idx + 1 < len(vt_positions) else len(wtext))
            cell_text = wtext[vt_pos:end_pos]
            if search_term not in cell_text:
                continue
            # Found the player's cell.  Locate the table that owns this cell.
            table_start = wtext.rfind('{|', 0, vt_pos)
            if table_start < 0:
                continue
            header_section = wtext[table_start:vt_pos]
            # Extract column team names from "! [width=...] [[Team Name]]" headers.
            col_teams_raw = re.findall(
                r'!\s*(?:[^\|\n]*\|)?\s*\[\[([^\]|#\n]+)',
                header_section
            )
            col_teams_list = [t.strip().lower() for t in col_teams_raw]
            # Column index = number of |valign=top| separators between
            # the table start and this cell's separator.
            col_idx = len(re.findall(r'\|valign=top\|', wtext[table_start:vt_pos]))
            if not col_teams_list or col_idx >= len(col_teams_list):
                continue
            col_team = col_teams_list[col_idx]
            t_words  = [w for w in cand_team_l.split() if len(w) >= 4]
            if cand_team_l in col_team or any(w in col_team for w in t_words):
                return "supported"
            return "contradicted"

        return ""

    except Exception:
        return ""


# ─── Text cleaning (same as training) ────────────────────────────────────────
def clean_text(text: str) -> str:
    text = str(text).lower()
    text = re.sub(r'http\S+|www\S+|https\S+', '', text)
    text = re.sub(r'<.*?>', '', text)
    text = re.sub(r'[^a-zA-Z\s]', '', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text


def preprocess(text: str):
    cleaned  = clean_text(text)
    entities = []

    if NER_AVAILABLE:
        raw_doc  = nlp(text)
        entities = [{"text": ent.text, "type": ent.label_} for ent in raw_doc.ents]

        if not entities:
            titled_doc = nlp(text.title())
            entities   = [{"text": ent.text, "type": ent.label_} for ent in titled_doc.ents]

        entities    = _clean_entities(entities, text)
        clean_doc   = nlp(cleaned)
        model_input = " ".join([
            token.lemma_ for token in clean_doc
            if not token.is_stop and not token.is_punct and len(token.lemma_) > 2
        ])
    else:
        model_input = cleaned

    return model_input, entities


# ─── Google News RSS ──────────────────────────────────────────────────────────
def search_google_news(query: str, max_results: int = 5) -> list:
    try:
        url  = f"https://news.google.com/rss/search?q={urllib.parse.quote(query)}&hl=en-US&gl=US&ceid=US:en"
        feed = feedparser.parse(url)
        return [
            {
                "title":     e.get("title", ""),
                "link":      e.get("link", ""),
                "published": e.get("published", ""),
                "source":    e.get("source", {}).get("title", "Google News"),
            }
            for e in feed.entries[:max_results]
        ]
    except Exception:
        return []


# ─── Stabilized RSS (canonical queries + dedupe + majority vote) ─────────────
_RSS_QUERY_CACHE: dict[str, tuple[float, list]] = {}
RSS_QUERY_CACHE_TTL_SEC = 6 * 3600  # 6 hours — same query returns same articles
RSS_STABLE_MIN_HEADLINES = 2        # need 2+ agreeing headlines to override Wikipedia


def _normalize_rss_headline(title: str) -> str:
    t = re.sub(r"\s*-\s*[^-]{3,80}$", "", title.strip())
    t = re.sub(r"[^a-z0-9\s]", " ", t.lower())
    return " ".join(t.split())


def _rss_query_cache_get(key: str) -> list | None:
    entry = _RSS_QUERY_CACHE.get(key)
    if not entry:
        return None
    expires, items = entry
    if time.time() > expires:
        _RSS_QUERY_CACHE.pop(key, None)
        return None
    return items


def _rss_query_cache_set(key: str, items: list) -> None:
    if len(_RSS_QUERY_CACHE) > 200:
        oldest = min(_RSS_QUERY_CACHE, key=lambda k: _RSS_QUERY_CACHE[k][0])
        _RSS_QUERY_CACHE.pop(oldest, None)
    _RSS_QUERY_CACHE[key] = (time.time() + RSS_QUERY_CACHE_TTL_SEC, items)


def search_google_news_cached(query: str, max_results: int = 5) -> list:
    key = _normalize_claim_key(query)
    hit = _rss_query_cache_get(key)
    if hit is not None:
        return hit
    items = search_google_news(query, max_results=max_results)
    _rss_query_cache_set(key, items)
    return items


def _score_captain_headline(title: str, person: str, fmt: str) -> str:
    """Per-headline signal: supported | contradicted | neutral (deterministic)."""
    hl = title.lower()
    player_lower = person.lower()
    last_name    = player_lower.split()[-1]
    if player_lower not in hl and last_name not in hl:
        return "neutral"
    if "captain" not in hl and "captaincy" not in hl:
        return "neutral"
    if not any(tok in hl for tok in CRICKET_FORMAT_HEADLINE_TOKENS.get(fmt, ())):
        return "neutral"
    if hl.strip().endswith("?") or hl.startswith("did ") or hl.startswith("is "):
        return "neutral"

    strong_resign = (
        "stepped down as", "stepping down as", "resigned as", "quit as captain",
        "removed as captain", "sacked as captain", "replaced as captain",
        "no longer captain", "former captain", "ex-captain", "axed as captain",
    )
    soft_resign = (
        "stepping down", "leaves captaincy", "leave captaincy", "leaving captaincy",
        "captaincy future", "end of captaincy", "give up captaincy",
    )
    appoint_hits = (
        "appointed test captain", "appointed odi captain", "appointed t20 captain",
        "appointed captain", "named captain", "new test captain", "new odi captain",
        "made captain", "takes over as captain", "takes charge as captain",
        "confirmed as captain", "remains captain", "continues as captain",
    )
    if any(m in hl for m in strong_resign):
        return "contradicted"
    if any(m in hl for m in appoint_hits):
        return "supported"
    if any(m in hl for m in soft_resign):
        return "contradicted"
    if re.search(rf"\b{fmt}\b.*captain|\bcaptain\b.*\b{fmt}\b", hl):
        if re.search(r"\bwas\s+(?:the\s+)?(?:\w+\s+)?captain\b", hl):
            return "contradicted"
        if "remains" in hl or "continues" in hl or "still captain" in hl:
            return "supported"
    return "neutral"


def _fetch_merged_rss(queries: list, max_per_query: int = 4, max_total: int = 10) -> list:
    seen_norm: set[str] = set()
    merged: list = []
    for query in queries:
        q = (query or "").strip()
        if len(q) < 4:
            continue
        for item in search_google_news_cached(q, max_results=max_per_query):
            norm = _normalize_rss_headline(item.get("title", ""))
            if not norm or norm in seen_norm:
                continue
            seen_norm.add(norm)
            merged.append(item)
            if len(merged) >= max_total:
                return merged
    return merged


def _rss_majority_verdict(support: int, contradict: int, min_headlines: int = None) -> str:
    min_h = RSS_STABLE_MIN_HEADLINES if min_headlines is None else min_headlines
    if contradict >= min_h and contradict > support:
        return "contradicted"
    if support >= min_h and support > contradict:
        return "supported"
    return "unverified"


def _is_question_headline(title: str) -> bool:
    hl = title.strip().lower()
    return (
        hl.endswith("?")
        or hl.startswith(("did ", "is ", "was ", "has ", "could ", "will ", "can ", "are "))
    )


def detect_fact_claim_category(claim_words: set, expanded: str) -> str:
    if claim_words & DEATH_WORDS:
        return "death"
    if claim_words & ARREST_WORDS:
        return "arrest"
    if claim_words & RESIGN_WORDS:
        return "resign"
    if claim_words & WIN_CLAIM_WORDS:
        return "win"
    if claim_words & LOSS_CLAIM_WORDS:
        return "loss"
    if ("prime" in claim_words and "minister" in claim_words) or "premier" in claim_words:
        return "role_pm"
    if "chief" in claim_words and "minister" in claim_words:
        return "role_cm"
    if "president" in claim_words:
        return "role_president"
    if claim_words & TEAM_CLAIM_WORDS:
        return "team"
    if claim_words & {"appointed", "elected", "named", "sworn", "inaugurated"}:
        return "appointment"
    return "generic"


def claim_subjects_from_terms(search_terms: list, entities: list, claim_words: set) -> set:
    subjects: set = set()
    for t in search_terms[:3]:
        for w in re.sub(r"[^a-zA-Z\s]", "", t.lower()).split():
            if len(w) > 2 and w not in GENERIC_SEARCH_WORDS:
                subjects.add(w)
    for e in entities:
        if e["type"] in ("GPE", "PERSON", "ORG", "EVENT"):
            for w in e["text"].lower().split():
                if len(w) > 2:
                    subjects.add(w)
    return subjects


def build_canonical_rss_queries(
    category: str,
    search_terms: list,
    claim: str,
    claim_words: set,
    *,
    person: str = "",
    team: str = "",
    year: str = "",
    league: str = "",
) -> list:
    primary   = " ".join(search_terms[:2]).strip()
    person_t  = (person or (search_terms[0] if search_terms else "")).strip().title()
    team_t    = team.strip().title() if team else ""
    queries: list = []

    if category == "death":
        queries = (
            [f'"{person_t}" death died', f'"{person_t}" obituary funeral', f"{person_t} passed away"]
            if person_t else [f"{primary} death died", f"{primary} obituary"]
        )
    elif category == "arrest":
        queries = (
            [f'"{person_t}" arrested jailed', f"{person_t} prison custody", f"{person_t} convicted detained"]
            if person_t else [f"{primary} arrested jailed", f"{primary} prison custody"]
        )
    elif category == "resign":
        queries = (
            [f'"{person_t}" resigned stepped down', f"{person_t} removed sacked", f"{person_t} quit office"]
            if person_t else [f"{primary} resigned", f"{primary} stepped down removed"]
        )
    elif category in ("win", "loss"):
        queries = [primary, f"{primary} won victory champion", f"{primary} match result"]
        if year and league:
            queries.append(f"{year} {league} winner champion")
    elif category == "role_pm":
        queries = (
            [f'"{person_t}" prime minister', f"{person_t} sworn prime minister", f"{person_t} PM"]
            if person_t else [f"{primary} prime minister", primary]
        )
    elif category == "role_cm":
        queries = (
            [f'"{person_t}" chief minister', f"{person_t} CM provincial"]
            if person_t else [f"{primary} chief minister", primary]
        )
    elif category == "role_president":
        queries = (
            [f'"{person_t}" president', f"{person_t} sworn president"]
            if person_t else [f"{primary} president", primary]
        )
    elif category == "team":
        if person_t and team_t:
            queries = [
                f'"{person_t}" {team_t} squad',
                f"{person_t} {team_t} signed retained",
                f"{person_t} plays for {team_t}",
            ]
        else:
            queries = [primary, f"{primary} squad team player"]
    elif category == "appointment":
        queries = (
            [f'"{person_t}" appointed named', f"{person_t} sworn takes charge"]
            if person_t else [f"{primary} appointed", primary]
        )
    else:
        queries = [primary, f"{primary} news latest", f"{primary} official"]

    out, seen = [], set()
    for q in queries:
        q = q.strip()
        if len(q) > 3 and q.lower() not in seen:
            seen.add(q.lower())
            out.append(q)
    return out[:4]


def _score_headline_for_category(
    title: str,
    category: str,
    claim_words: set,
    subjects: set,
    *,
    team: str = "",
    cand_person: str = "",
) -> str:
    if _is_question_headline(title):
        return "neutral"
    hl   = title.lower()
    hl_w = set(re.sub(r"[^a-zA-Z\s]", "", hl).split())

    def _subj_ok(required: bool = True) -> bool:
        if not subjects and not cand_person:
            return True
        if subjects and any(s in hl for s in subjects):
            return True
        if cand_person:
            pl = cand_person.lower()
            if pl in hl or pl.split()[-1] in hl:
                return True
        return not required

    if category == "death":
        if not _subj_ok(False):
            return "neutral"
        if hl_w & DEATH_WORDS:
            return "supported"
        if any(w in hl for w in ("alive", "hospitalized", "recovering", "discharged", "speaks", "says", "visited")):
            return "contradicted"
    elif category == "arrest":
        if not _subj_ok():
            return "neutral"
        if hl_w & {"arrested", "jailed", "imprisoned", "detained", "convicted", "custody", "remand", "incarcerated"}:
            return "supported"
        if any(w in hl for w in ("acquitted", "released", "freed", "cleared", "innocent", "bail")):
            return "contradicted"
    elif category == "resign":
        if not _subj_ok():
            return "neutral"
        if hl_w & {"resigned", "quit", "removed", "fired", "sacked", "dismissed", "stepped", "ousted", "expelled"}:
            return "supported"
        if any(w in hl for w in ("remains", "continues", "stays", "reappointed", "retained")):
            return "contradicted"
    elif category == "win":
        for subj in subjects:
            for p in (f"beat {subj}", f"defeated {subj}", f"eliminated {subj}", f"over {subj}"):
                if p in hl:
                    return "contradicted"
        if _subj_ok() and (hl_w & WIN_CLAIM_WORDS):
            return "supported"
        if _subj_ok() and (hl_w & LOSS_CLAIM_WORDS):
            return "contradicted"
    elif category == "loss":
        if _subj_ok() and (hl_w & LOSS_CLAIM_WORDS):
            return "supported"
        if _subj_ok() and (hl_w & WIN_CLAIM_WORDS):
            return "contradicted"
    elif category == "role_pm":
        if not _subj_ok(False):
            return "neutral"
        former_pm = any(
            p in hl for p in (
                "former pm", "ex-pm", "ex pm", "former prime minister",
                "ex prime minister", "ousted", "deposed",
            )
        )
        pm_hit  = ("prime" in hl and "minister" in hl) or "premier" in hl or re.search(r"\bpm\b", hl)
        cm_only = ("chief" in hl and "minister" in hl) and not pm_hit
        if former_pm or cm_only:
            return "contradicted"
        if pm_hit and _subj_ok():
            return "supported"
    elif category == "role_cm":
        if ("chief" in hl and "minister" in hl) or re.search(r"\bcm\b", hl):
            if _subj_ok(False):
                return "supported"
    elif category == "role_president":
        if "president" in hl and _subj_ok(False):
            if "prime" in hl and "minister" in hl:
                return "contradicted"
            return "supported"
    elif category == "team":
        if not cand_person or not team:
            return "neutral"
        pl, last = cand_person.lower(), cand_person.lower().split()[-1]
        team_l   = team.lower()
        team_kw  = [w for w in team_l.split() if len(w) >= 4]
        if pl not in hl and last not in hl:
            return "neutral"
        if " vs " in hl or " versus " in hl:
            return "neutral"
        if team_l in hl or any(w in hl for w in team_kw):
            return "supported"
        if any(w in hl for w in ("released", "dropped", "left", "departed", "exit", "sold")):
            return "contradicted"
    elif category == "appointment":
        if not _subj_ok():
            return "neutral"
        if any(w in hl for w in ("appointed", "named", "sworn", "elected", "takes charge", "inaugurated")):
            return "supported"
    elif category == "generic":
        sig = [w for w in claim_words if len(w) > 4 and w not in GENERIC_SEARCH_WORDS]
        if _subj_ok(False) and sum(1 for w in sig if w in hl) >= 2:
            return "supported"
    return "neutral"


def stabilized_rss_fact_search(
    category: str,
    search_terms: list,
    claim_words: set,
    entities: list,
    claim: str,
    *,
    subjects: set = None,
    person: str = "",
    team: str = "",
    year: str = "",
    league: str = "",
    min_headlines: int = None,
) -> tuple[list, str]:
    """
    General-purpose stabilized RSS for all fact-check categories.
    Canonical queries, deduped headlines, majority vote (default: 2+ agreeing).
    """
    if subjects is None:
        subjects = claim_subjects_from_terms(search_terms, entities, claim_words)
    queries = build_canonical_rss_queries(
        category, search_terms, claim, claim_words,
        person=person, team=team, year=year, league=league,
    )
    merged  = _fetch_merged_rss(queries)
    support = contradict = 0
    for item in merged:
        score = _score_headline_for_category(
            item.get("title", ""),
            category,
            claim_words,
            subjects,
            team=team,
            cand_person=person,
        )
        if score == "supported":
            support += 1
        elif score == "contradicted":
            contradict += 1
    return merged, _rss_majority_verdict(support, contradict, min_headlines)


def stabilized_rss_team_search(person: str, team: str, year: int = None) -> tuple[list, str]:
    y = str(year) if year else ""
    return stabilized_rss_fact_search(
        "team",
        [person],
        TEAM_CLAIM_WORDS,
        [],
        "",
        subjects=set(),
        person=person,
        team=team,
        year=y,
    )


def stabilized_rss_captain_search(
    person: str,
    fmt: str,
    country: str = "Pakistan",
) -> tuple[list, str]:
    """National format captain — uses captain-specific headline scoring."""
    fmt_label  = {"odi": "ODI", "test": "Test", "t20": "T20"}.get(fmt, fmt)
    person_t   = person.strip().title()
    country_t  = country.strip().title()
    queries = [
        f'"{person_t}" {fmt_label} captain {country_t}',
        f"{person_t} appointed {fmt_label} captain {country_t}",
        f"{person_t} {fmt_label} cricket captain {country_t}",
    ]
    merged = _fetch_merged_rss(queries)
    support = contradict = 0
    for item in merged:
        score = _score_captain_headline(item.get("title", ""), person, fmt)
        if score == "supported":
            support += 1
        elif score == "contradicted":
            contradict += 1
    return merged, _rss_majority_verdict(support, contradict)


# ─── Multi-word name phrase extractor ────────────────────────────────────────
_NOT_NAMES = {
    # ── Auxiliary / modal verbs ───────────────────────────────────────────────
    "Is", "Are", "Was", "Were", "Be", "Been", "Being",
    "Did", "Does", "Do", "Done",
    "Has", "Have", "Had",
    "Will", "Would", "Can", "Could", "Should", "Shall", "May", "Might", "Must",
    # ── Articles, conjunctions, prepositions ─────────────────────────────────
    "The", "A", "An",
    "And", "Or", "But", "Nor", "So", "Yet",
    "In", "On", "At", "To", "For", "Of", "With", "By", "From", "Into",
    "About", "Above", "Below", "Between", "Against", "Among", "Around",
    "After", "Before", "During", "Since", "Until", "While", "Without",
    "That", "This", "These", "Those", "Such",
    # ── Pronouns / determiners ────────────────────────────────────────────────
    "He", "She", "It", "They", "We", "You", "I",
    "His", "Her", "Its", "Their", "Our", "Your", "My",
    "Him", "Them", "Us",
    "Who", "Whom", "Whose", "Which", "What", "When", "Where", "Why", "How",
    "Than", "Then", "Also", "Just", "Still", "Even", "Not", "No", "Yes",
    # ── Common general verbs ──────────────────────────────────────────────────
    "Say", "Says", "Said", "Tell", "Tells", "Told",
    "Make", "Makes", "Made", "Take", "Takes", "Took",
    "Give", "Gives", "Gave", "Get", "Gets", "Got",
    "Come", "Comes", "Came", "Go", "Goes", "Went",
    "See", "Sees", "Saw", "Know", "Knows", "Knew",
    "Think", "Thinks", "Thought", "Put", "Keep", "Kept",
    "Claim", "Claims", "Claimed", "Alleged", "Reportedly",
    "According", "Report", "Reports", "Reported", "Sources",
    "Face", "Faces", "Faced", "Show", "Shows", "Showed",
    # ── Status / claim words ──────────────────────────────────────────────────
    "Dead", "Alive", "Missing",
    "True", "False", "Real", "Fake", "Correct", "Wrong",
    "Former", "Current", "Ex", "Late", "New", "Recent",
    # ── Role / title words ────────────────────────────────────────────────────
    "Prime", "Minister", "President", "Chief", "Governor", "Senator",
    "Mayor", "General", "Colonel", "Admiral", "Commander",
    "Chairman", "Secretary", "Deputy", "Assistant", "Director",
    "Manager", "Coach", "Trainer", "Officer", "Inspector", "Commissioner",
    "Judge", "Justice", "Federal", "Provincial", "Local",
    "Jail", "Prison", "Custody",
    "Resign", "Resigned", "Fired", "Killed", "Died", "Death",
    # ── Country / region names ────────────────────────────────────────────────
    "Pakistan", "India", "China", "America", "England", "Australia",
    "Bangladesh", "Afghanistan", "Britain", "France", "Germany",
    "Russia", "Saudi", "Arabia", "Iran", "Turkey", "Nepal",
    "Punjab", "Sindh", "Balochistan", "Kashmir",
    "Asian", "European", "American", "Pakistani", "Indian", "British",
    # ── Time / quantity words ─────────────────────────────────────────────────
    "Year", "Years", "Month", "Months", "Week", "Weeks", "Day", "Days",
    "Time", "Hour", "First", "Second", "Third", "Last", "Next",
    "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
    # ── Sports / cricket specific ─────────────────────────────────────────────
    "Won", "Win", "Wins", "Winning", "Lost", "Lose", "Beat", "Beats",
    "Cup", "World", "Series", "Match", "Game", "Final", "Semi",
    "Tournament", "League", "Championship", "Trophy", "Title",
    "Election", "Vote", "Votes", "Elected", "Qualify", "Qualified",
    "Cricket", "Football", "Hockey", "Tennis", "Olympic", "Olympics",
    "Icc", "Pcb", "Bcci", "Odi", "T20", "Test",
    "Batting", "Bowling", "Fielding", "Wicket", "Wickets",
    "Innings", "Over", "Overs", "Ball", "Runs", "Century", "Fifty",
    # ── Gender / category qualifiers ─────────────────────────────────────────
    "Mens", "Womens", "Men", "Women", "Ladies", "Senior", "Junior",
    "Boys", "Girls", "Under", "Open", "Indoor", "Outdoor",
    # ── Action / role verbs ───────────────────────────────────────────────────
    "Plays", "Play", "Playing", "Player", "Represents", "Representing",
    "Captain", "Captains", "Captained", "Scored", "Scores", "Scoring",
    "Team", "National", "Squad", "Member", "Selected", "Appointed",
}

_NOT_NAMES |= {w.title() for w in (
    TEAM_CLAIM_WORDS | WIN_CLAIM_WORDS | LOSS_CLAIM_WORDS |
    NEGATIVE_CLAIM_WORDS | ACTIVE_WORDS
)}

_NOT_NAMES_LOWER = {w.lower() for w in _NOT_NAMES}

def _clean_entities(entities: list, text: str = "") -> list:
    if not entities:
        return entities

    pos_map: dict = {}
    if NER_AVAILABLE and text:
        try:
            for token in nlp(text):
                pos_map[token.text.lower()] = token.pos_
        except Exception:
            pass

    result = []
    for e in entities:
        if e["type"] == "PERSON":
            clean_words = [
                w for w in e["text"].split()
                if pos_map.get(w.lower(), "") not in ("VERB", "AUX")
                and w.lower() not in _NOT_NAMES_LOWER
            ]
            if clean_words:
                result.append({"text": " ".join(clean_words), "type": "PERSON"})
        else:
            result.append(e)
    return result


def extract_name_phrases(text: str) -> list:
    titled = text.title()
    words  = re.sub(r'[^a-zA-Z\s]', ' ', titled).split()
    phrases, current = [], []

    for word in words:
        if len(word) > 1 and word not in _NOT_NAMES and word[0].isupper():
            current.append(word)
        else:
            if len(current) >= 2:
                phrases.append(" ".join(current))
            current = []

    if len(current) >= 2:
        phrases.append(" ".join(current))

    return phrases


def _headlines_show_activity(sources: list) -> bool:
    if not sources:
        return False
    if not NER_AVAILABLE:
        return True
    try:
        for src in sources:
            doc = nlp(src["title"])
            for token in doc:
                if token.pos_ == "VERB" and token.tag_ in ("VBZ", "VBP", "VBG"):
                    return True
    except Exception:
        return bool(sources)
    return False


# ─── Smart search term extraction ────────────────────────────────────────────
def get_search_terms(claim: str, entities: list) -> list:
    multi_persons = [e["text"] for e in entities
                     if e["type"] == "PERSON" and len(e["text"].split()) > 1]
    if multi_persons:
        return multi_persons[:2]

    phrases = extract_name_phrases(claim)
    if phrases:
        return phrases[:2]

    single_persons = [e["text"] for e in entities
                      if e["type"] == "PERSON" and len(e["text"]) > 5]
    if single_persons:
        return single_persons[:2]

    orgs = [e["text"] for e in entities if e["type"] == "ORG"]
    if orgs:
        return orgs[:2]

    claim_lower_set = set(re.sub(r'[^a-zA-Z\s]', '', claim).lower().split())
    if claim_lower_set & WIN_CLAIM_WORDS:
        events = [e["text"] for e in entities if e["type"] in ("EVENT", "WORK_OF_ART")]
        gpes   = [e["text"] for e in entities if e["type"] == "GPE"]
        if events:
            subject = gpes[:1] if gpes else []
            return (subject + events[:1])[:3]

    claim_lower = re.sub(r'[^a-zA-Z\s]', '', claim).lower()
    all_words   = claim_lower.split()

    if set(all_words) & WIN_CLAIM_WORDS:
        countries    = [w for w in all_words if w in COUNTRY_WORDS]
        content_kw   = [w for w in all_words
                        if w not in GENERIC_SEARCH_WORDS and len(w) > 3]
        combined = (countries[:1] + content_kw)[:3]
        if combined:
            return combined

    words = [w for w in all_words
             if w not in GENERIC_SEARCH_WORDS and len(w) > 3]
    return words[:3]


# ─── Fact-checking engine ─────────────────────────────────────────────────────
def fact_check(claim: str, entities: list) -> tuple[list, str]:
    cache_key = _normalize_claim_key(claim)
    cached    = _fact_cache_get(cache_key)
    if cached is not None:
        return cached

    expanded    = expand_abbreviations(claim)
    claim_words = set(re.sub(r'[^a-zA-Z\s]', '', expanded.lower()).split())

    person_entities = [e["text"] for e in entities
                       if e["type"] == "PERSON" and len(e["text"].split()) >= 2]
    if not person_entities:
        person_entities = extract_name_phrases(claim)
    wiki_data = {}
    for person in person_entities[:2]:
        data = wikipedia_lookup(person)
        if data:
            wiki_data[person] = data

    nat_fmt, is_nat_captain = _is_national_format_captain_claim(claim_words, expanded)
    if is_nat_captain:
        persons = person_entities or extract_name_phrases(claim)
        for person in persons[:2]:
            sources, verdict = _national_cricket_captain_check(
                person, nat_fmt, wiki_data, entities, expanded, claim_words
            )
            if verdict != "unverified":
                _fact_cache_set(cache_key, sources, verdict)
                return sources, verdict

    search_terms_early = get_search_terms(expanded, entities)

    if "alive" in claim_words:
        if wiki_data:
            for person, data in wiki_data.items():
                if data.get("alive") is False:
                    src, _ = stabilized_rss_fact_search(
                        "death", search_terms_early, claim_words, entities, expanded,
                        person=person,
                    )
                    _fact_cache_set(cache_key, src, "contradicted")
                    return src, "contradicted"
                if data.get("alive") is True and not (claim_words & DEATH_WORDS):
                    src, _ = stabilized_rss_fact_search(
                        "generic", search_terms_early, claim_words, entities, expanded,
                        person=person,
                    )
                    _fact_cache_set(cache_key, src, "supported")
                    return src, "supported"
        person_term = search_terms_early[0] if search_terms_early else ""
        if person_term:
            src, v = stabilized_rss_fact_search(
                "death", [person_term], claim_words, entities, expanded, person=person_term,
            )
            if v == "supported":
                _fact_cache_set(cache_key, src, "contradicted")
                return src, "contradicted"

    if claim_words & DEATH_WORDS and wiki_data:
        for person, data in wiki_data.items():
            if data.get("alive") is False:
                src, _ = stabilized_rss_fact_search(
                    "death", search_terms_early, claim_words, entities, expanded, person=person,
                )
                _fact_cache_set(cache_key, src, "supported")
                return src, "supported"
            if data.get("alive") is True:
                src, _ = stabilized_rss_fact_search(
                    "death", search_terms_early, claim_words, entities, expanded, person=person,
                )
                _fact_cache_set(cache_key, src, "contradicted")
                return src, "contradicted"

    if not (claim_words & NEGATIVE_CLAIM_WORDS) and wiki_data:
        claim_says_pm  = ("prime" in claim_words and "minister" in claim_words)
        claim_says_cm  = ("chief" in claim_words and "minister" in claim_words)
        claim_says_pres = "president" in claim_words
        for person, data in wiki_data.items():
            wiki_role = data.get("role", "")
            if claim_says_pm and not claim_says_cm:
                if wiki_role in ("chief minister", "former prime minister"):
                    src, _ = stabilized_rss_fact_search(
                        "role_pm", search_terms_early, claim_words, entities, expanded, person=person,
                    )
                    _fact_cache_set(cache_key, src, "contradicted")
                    return src, "contradicted"
                if wiki_role == "prime minister":
                    src, _ = stabilized_rss_fact_search(
                        "role_pm", search_terms_early, claim_words, entities, expanded, person=person,
                    )
                    _fact_cache_set(cache_key, src, "supported")
                    return src, "supported"
            if claim_says_cm and wiki_role == "chief minister":
                src, _ = stabilized_rss_fact_search(
                    "role_cm", search_terms_early, claim_words, entities, expanded, person=person,
                )
                _fact_cache_set(cache_key, src, "supported")
                return src, "supported"
            if claim_says_pres and wiki_role == "president":
                src, _ = stabilized_rss_fact_search(
                    "role_president", search_terms_early, claim_words, entities, expanded, person=person,
                )
                _fact_cache_set(cache_key, src, "supported")
                return src, "supported"

    # ── Stabilized Google News (all categories) ───────────────────────────────
    search_terms = search_terms_early or get_search_terms(expanded, entities)
    if not search_terms:
        _fact_cache_set(cache_key, [], "unverified")
        return [], "unverified"

    category = detect_fact_claim_category(claim_words, expanded)
    subjects = claim_subjects_from_terms(search_terms, entities, claim_words)
    year_m   = re.search(r"\b(20\d{2})\b", expanded)
    year_s   = year_m.group(1) if year_m else ""
    league_s = detect_league(expanded.lower())

    sources, rss_verdict = stabilized_rss_fact_search(
        category,
        search_terms,
        claim_words,
        entities,
        expanded,
        subjects=subjects,
        year=year_s,
        league=league_s,
    )
    if not sources:
        _fact_cache_set(cache_key, [], "unverified")
        return [], "unverified"

    hl_clean = re.sub(r"[^a-zA-Z\s]", "", " ".join(s["title"] for s in sources).lower())
    hl_words = set(hl_clean.split())
    is_action_claim = bool(claim_words & NEGATIVE_CLAIM_WORDS)

    # ── 1. Death claim ────────────────────────────────────────────────────────
    if claim_words & DEATH_WORDS:
        if rss_verdict == "supported":
            _fact_cache_set(cache_key, sources, "supported")
            return sources, "supported"
        _fact_cache_set(cache_key, sources, "contradicted")
        return sources, "contradicted"

    # ── 2. Arrest / jail claim ────────────────────────────────────────────────
    if claim_words & ARREST_WORDS:
        if rss_verdict == "supported":
            _fact_cache_set(cache_key, sources, "supported")
            return sources, "supported"
        if rss_verdict == "contradicted":
            _fact_cache_set(cache_key, sources, "contradicted")
            return sources, "contradicted"
        if sources:
            _fact_cache_set(cache_key, sources, "contradicted")
            return sources, "contradicted"

    # ── 3. Resignation / removal claim ───────────────────────────────────────
    if claim_words & RESIGN_WORDS:
        if rss_verdict == "supported":
            _fact_cache_set(cache_key, sources, "supported")
            return sources, "supported"
        if rss_verdict == "contradicted" or sources:
            _fact_cache_set(cache_key, sources, "contradicted")
            return sources, "contradicted"

    # ── 4. Win / result claim ─────────────────────────────────────────────────
    if claim_words & WIN_CLAIM_WORDS:
        claimed_subjects = set()
        for e in entities:
            if e["type"] in ("GPE", "PERSON", "ORG"):
                for w in e["text"].lower().split():
                    if len(w) > 2:
                        claimed_subjects.add(w)

        cricket_team = find_cricket_team_in_claim(expanded)
        if cricket_team:
            for w in cricket_team.lower().split():
                if len(w) > 3:
                    claimed_subjects.add(w)

        league_in_win = detect_league(expanded.lower())
        if league_in_win and claimed_subjects and year_s:
            champ_src, champ_v = stabilized_rss_fact_search(
                "win",
                search_terms,
                claim_words,
                entities,
                expanded,
                subjects=claimed_subjects,
                year=year_s,
                league=league_in_win,
            )
            if champ_v == "supported":
                _fact_cache_set(cache_key, champ_src, "supported")
                return champ_src, "supported"
            if champ_v == "contradicted":
                _fact_cache_set(cache_key, champ_src, "contradicted")
                return champ_src, "contradicted"

        if rss_verdict == "supported":
            _fact_cache_set(cache_key, sources, "supported")
            return sources, "supported"
        if rss_verdict == "contradicted":
            _fact_cache_set(cache_key, sources, "contradicted")
            return sources, "contradicted"
        if hl_words & LOSS_CLAIM_WORDS:
            _fact_cache_set(cache_key, sources, "contradicted")
            return sources, "contradicted"

    # ── 4.8 Team membership / captain claim ──────────────────────────────────
    nat_fmt_team, is_nat_captain_team = _is_national_format_captain_claim(claim_words, expanded)

    if claim_words & TEAM_CLAIM_WORDS:
        name_phrases     = extract_name_phrases(claim)
        _not_names_lower = {w.lower() for w in _NOT_NAMES}
        org_team = next(
            (e["text"].lower() for e in entities if e["type"] in ("ORG", "PRODUCT", "FAC")),
            ""
        )

        cand_team = org_team

        if not cand_team:
            for_pat = re.search(
                r'\bfor\s+([A-Za-z][A-Za-z ]+?)(?=\s+in\b|\s+at\b|\s+\d{4}\b|$)',
                claim, re.IGNORECASE
            )
            if for_pat:
                raw_team = for_pat.group(1).strip()
                raw_team = re.sub(
                    r'\s*\b(psl|ipl|bbl|cpl|t10|sa20|lpl|hundred)\b.*$',
                    '', raw_team, flags=re.IGNORECASE
                ).strip()
                if len(raw_team) > 2:
                    cand_team = raw_team.lower()

        if not cand_team and len(name_phrases) >= 2:
            cand_team = name_phrases[-1].lower()

        cand_person = ""
        for tcw in sorted(TEAM_CLAIM_WORDS, key=len, reverse=True):
            idx = claim.lower().find(tcw)
            if idx > 1:
                before_words = [
                    w for w in claim[:idx].split()
                    if len(w) > 2
                    and w.lower() not in _not_names_lower
                    and w.lower() not in GENERIC_SEARCH_WORDS
                ]
                candidate = " ".join(before_words)
                if candidate and candidate.lower() != cand_team:
                    cand_person = candidate
                    break

        if not cand_person:
            valid_ner = [
                p for p in person_entities
                if not any(w.lower() in _not_names_lower for w in p.split())
                and p.lower() != cand_team
            ]
            if valid_ner:
                cand_person = valid_ner[0]

        if not cand_person:
            for np in name_phrases:
                if np.lower() != cand_team:
                    cand_person = np
                    break

        if is_nat_captain_team and cand_person:
            sources, verdict = _national_cricket_captain_check(
                cand_person, nat_fmt_team, wiki_data, entities, expanded, claim_words
            )
            if verdict != "unverified":
                _fact_cache_set(cache_key, sources, verdict)
                return sources, verdict

        if cand_person and cand_team and cand_person.lower() != cand_team:
            CURRENT_YEAR  = datetime.datetime.now().year
            year_match    = re.search(r'\b(20\d{2})\b', claim)
            claim_year    = int(year_match.group(1)) if year_match else CURRENT_YEAR
            is_historical = claim_year < CURRENT_YEAR
            league_wiki   = detect_league(claim.lower())

            # ── Tier A: Wikipedia season page (any year) ──────────────────────
            # Season articles carry squad tables — most reliable signal.
            # Runs for ALL years including current season.
            if league_wiki and year_match:
                season_result = get_player_season_team(
                    cand_person, league_wiki, claim_year, cand_team
                )
                if season_result in ("supported", "contradicted"):
                    return sources, season_result

            if is_historical:
                if not year_match:
                    # Timeless claim (no year in text) — bio reflects current team,
                    # valid evidence for whether player ever played for this team.
                    wiki_p = (wiki_data.get(cand_person)
                              or wiki_data.get(cand_person.title())
                              or wikipedia_lookup(cand_person.title()))
                    wiki_summary = wiki_p.get("summary", "")
                    if wiki_summary:
                        team_in_bio = cand_team in wiki_summary
                        return sources, "supported" if team_in_bio else "contradicted"
                # Year-specific historical claim: bio reflects current team only —
                # using it would confuse present-day membership with past seasons.
                # Tier A (season page) is the only reliable source; if it returned
                # no match, we cannot determine the historical assignment.
            else:
                # ── Current-year: 5-tier player-team verification ─────────────
                person_last    = cand_person.lower().split()[-1]
                player_lower_c = cand_person.lower()
                team_kw        = [w for w in cand_team.split() if len(w) >= 4]
                is_full_name   = len(cand_person.split()) >= 2

                # ── Tier B: Wikipedia team page ───────────────────────────────
                # Only trust if the player's name is directly tied to an
                # active-role signal (captain, signed, retained, etc.) within
                # 60 chars — prevents false positives from historical stats
                # mentions where "player X" appears near unrelated squad text.
                if WIKI_AVAILABLE and is_full_name:
                    try:
                        t_page = _wiki.page(cand_team.title())
                        if t_page.exists():
                            t_text = t_page.text[:8000].encode("ascii", "ignore").decode().lower()
                            _pl_esc = re.escape(player_lower_c)
                            _la_esc = re.escape(person_last)
                            _yr     = str(claim_year)
                            _role   = r'(?:captain|captained|captains|signed|retained|leads?\b|current|squad|member|plays\s+for)'
                            _active_patterns = [
                                rf'{_pl_esc}.{{0,60}}{_role}',
                                rf'{_role}.{{0,60}}{_pl_esc}',
                                rf'{_pl_esc}.{{0,80}}{_yr}',
                                rf'{_yr}.{{0,80}}{_pl_esc}',
                                rf'{_la_esc}.{{0,60}}{_role}',
                                rf'{_role}.{{0,60}}{_la_esc}',
                            ]
                            if any(re.search(p, t_text) for p in _active_patterns):
                                return sources, "supported"
                    except Exception:
                        pass

                # ── Tier C/D: Stabilized team RSS (majority vote) ───────────────
                if is_full_name:
                    sq_src, sq_v = stabilized_rss_team_search(
                        cand_person, cand_team, claim_year
                    )
                    if sq_v == "supported":
                        _fact_cache_set(cache_key, sq_src, "supported")
                        return sq_src, "supported"
                    if sq_v == "contradicted":
                        _fact_cache_set(cache_key, sq_src, "contradicted")
                        return sq_src, "contradicted"
                    sources = sq_src or sources

                # ── Tier E: Player bio fallback ───────────────────────────────
                player_seen = any(
                    player_lower_c in s.get("title", "").lower()
                    or person_last in s.get("title", "").lower()
                    for s in (sources or [])
                )
                if player_seen and is_full_name:
                    _wiki_p = (wiki_data.get(cand_person)
                               or wiki_data.get(cand_person.title())
                               or wikipedia_lookup(cand_person.title()))
                    _bio = _wiki_p.get("summary", "")
                    if _bio:
                        _team_in_bio = cand_team in _bio or any(w in _bio for w in team_kw)
                        if _team_in_bio:
                            return sources, "supported"
                        # Bio doesn't mention the team — absence is not contradiction;
                        # lead sections focus on international career, not franchise.

                if league_wiki and cand_person and is_full_name:
                    p_src, p_v = stabilized_rss_fact_search(
                        "team",
                        [cand_person],
                        claim_words,
                        entities,
                        expanded,
                        person=cand_person,
                        team=cand_team or league_wiki,
                    )
                    if p_v == "supported":
                        _fact_cache_set(cache_key, p_src, "supported")
                        return p_src, "supported"
                    if p_v == "contradicted":
                        _fact_cache_set(cache_key, p_src, "contradicted")
                        return p_src, "contradicted"

        # ── National cricket captain (no explicit team phrase in claim) ───────
        if "captain" in claim_words and cand_person and not cand_team:
            nat_fmt_fb, is_nat_fb = _is_national_format_captain_claim(claim_words, expanded)
            if not is_nat_fb:
                nat_fmt_fb = extract_cricket_format(expanded, claim_words)
                is_nat_fb  = bool(nat_fmt_fb) and bool(
                    claim_words & NATIONAL_CRICKET_COUNTRIES
                    or "national" in claim_words or "cricket" in claim_words
                )
            if is_nat_fb and nat_fmt_fb:
                sources, verdict = _national_cricket_captain_check(
                    cand_person, nat_fmt_fb, wiki_data, entities, expanded, claim_words
                )
                if verdict != "unverified":
                    _fact_cache_set(cache_key, sources, verdict)
                    return sources, verdict
            elif claim_words & NATIONAL_CRICKET_COUNTRIES or "national" in claim_words:
                wiki_p = wiki_data.get(cand_person) or wikipedia_lookup(cand_person)
                ncc = wiki_p.get("national_cricket_captain", "")
                if ncc == "current":
                    _fact_cache_set(cache_key, sources, "supported")
                    return sources, "supported"
                if ncc == "former":
                    _fact_cache_set(cache_key, sources, "contradicted")
                    return sources, "contradicted"

    # ── 5. Role / position claim (stabilized RSS) ─────────────────────────────
    if not is_action_claim:
        claim_says_pm   = ("prime" in claim_words and "minister" in claim_words) or "premier" in claim_words
        claim_says_cm   = "chief" in claim_words and "minister" in claim_words
        claim_says_pres = "president" in claim_words

        if claim_says_pm and not claim_says_cm:
            if rss_verdict in ("supported", "contradicted"):
                _fact_cache_set(cache_key, sources, rss_verdict)
                return sources, rss_verdict
        if claim_says_cm:
            cm_src, cm_v = stabilized_rss_fact_search(
                "role_cm", search_terms, claim_words, entities, expanded, subjects=subjects,
            )
            if cm_v in ("supported", "contradicted"):
                _fact_cache_set(cache_key, cm_src, cm_v)
                return cm_src, cm_v
        if claim_says_pres:
            if rss_verdict in ("supported", "contradicted"):
                _fact_cache_set(cache_key, sources, rss_verdict)
                return sources, rss_verdict

    # ── 6. Loss-only / generic claims via stabilized RSS ──────────────────────
    if claim_words & LOSS_CLAIM_WORDS and rss_verdict in ("supported", "contradicted"):
        _fact_cache_set(cache_key, sources, rss_verdict)
        return sources, rss_verdict

    if category == "generic" and rss_verdict == "supported":
        _fact_cache_set(cache_key, sources, "supported")
        return sources, "supported"

    # ── 7. Generic negative claim ─────────────────────────────────────────────
    if claim_words & NEGATIVE_CLAIM_WORDS:
        if rss_verdict == "contradicted":
            _fact_cache_set(cache_key, sources, "contradicted")
            return sources, "contradicted"
        if _headlines_show_activity(sources):
            _fact_cache_set(cache_key, sources, "contradicted")
            return sources, "contradicted"

    _fact_cache_set(cache_key, sources, "unverified")
    return sources, "unverified"


# ─── API ──────────────────────────────────────────────────────────────────────
class PredictRequest(BaseModel):
    text: str


@app.post("/predict")
def predict(req: PredictRequest):
    raw = req.text.strip()
    if len(raw) < 10:
        raise HTTPException(status_code=400, detail="Text too short.")

    model_input, entities = preprocess(raw)

    if USE_BERT:
        import torch
        inputs = bert_tokenizer(
            model_input, return_tensors="pt",
            truncation=True, padding=True, max_length=128
        )
        # DistilBERT has no token_type_ids; tokenizer may still return them.
        inputs.pop("token_type_ids", None)
        with torch.no_grad():
            logits = bert_model(**inputs).logits
        import torch.nn.functional as F
        probs_tensor = F.softmax(logits, dim=1)[0]
        probs        = probs_tensor.numpy()
        pred         = int(probs.argmax())
        label        = id2label[pred]
        confidence   = round(float(probs[pred]) * 100, 1)
    else:
        pred       = model.predict([model_input])[0]
        probs      = model.predict_proba([model_input])[0]
        label      = label_encoder.inverse_transform([pred])[0]
        confidence = round(float(probs[pred]) * 100, 1)

    if max(probs) < 0.50:
        label = "uncertain"

    sources, fact_verdict = fact_check(raw, entities)

    claim_words = set(re.sub(r"[^a-zA-Z\s]", "", expand_abbreviations(raw).lower()).split())
    is_captain_role = "captain" in claim_words or "skipper" in claim_words
    is_pm_role = ("prime" in claim_words and "minister" in claim_words) or "premier" in claim_words
    is_structured_role = (
        is_captain_role
        or is_pm_role
        or ("chief" in claim_words and "minister" in claim_words)
        or "president" in claim_words
        or bool(claim_words & DEATH_WORDS)
        or bool(claim_words & ARREST_WORDS)
        or bool(claim_words & RESIGN_WORDS)
        or bool(claim_words & TEAM_CLAIM_WORDS)
        or bool(claim_words & WIN_CLAIM_WORDS)
    )

    if fact_verdict == "contradicted" and label in ("real", "uncertain"):
        label      = "fake"
        confidence = max(confidence, 72.0)
    elif fact_verdict == "supported" and label in ("fake", "uncertain"):
        label      = "real"
        confidence = max(confidence, 72.0)
    elif fact_verdict == "unverified" and label == "real" and is_structured_role:
        label      = "uncertain"
        confidence = min(confidence, 62.0)

    return {
        "label":        label,
        "confidence":   confidence,
        "entities":     entities,
        "sources":      sources,
        "fact_verdict": fact_verdict,
    }


@app.get("/health")
def health():
    return {"status": "ok"}
