from django.apps import AppConfig

class DetectionConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'detection'

    def ready(self):
        # Pre-load all models into memory when Django starts
        # so the first request is not slow
        try:
            from .models_loader import get_models
            get_models()
        except Exception as e:
            print(f"[WARNING] Could not pre-load models on startup: {e}")
            print("Models will be loaded on first request instead.")
