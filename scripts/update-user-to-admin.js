/**
 * Quick script to update an existing user to admin role
 * 
 * Usage:
 *   node scripts/update-user-to-admin.js
 */

const { MongoClient } = require('mongodb');
const readline = require('readline');

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error('❌ Error: MONGODB_URI is not defined');
  console.log('Please set MONGODB_URI environment variable');
  process.exit(1);
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function updateToAdmin() {
  const client = new MongoClient(uri);

  try {
    console.log('🔌 Connecting to MongoDB...');
    await client.connect();
    console.log('✅ Connected to MongoDB\n');

    const db = client.db('verifyme');
    const users = db.collection('users');

    // Get email
    const email = await question('Enter user email to make admin: ');

    if (!email) {
      console.error('❌ Email is required!');
      process.exit(1);
    }

    // Check if user exists
    const user = await users.findOne({ email });
    if (!user) {
      console.error(`❌ User with email "${email}" not found!`);
      process.exit(1);
    }

    // Show current role
    console.log(`\n📋 Current user info:`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Username: ${user.username}`);
    console.log(`   Current Role: ${user.role || 'user'}`);

    // Confirm update
    const confirm = await question('\n⚠️  Update this user to admin? (y/n): ');
    if (confirm.toLowerCase() !== 'y') {
      console.log('❌ Operation cancelled.');
      return;
    }

    // Update to admin
    const result = await users.updateOne(
      { email },
      { $set: { role: 'admin' } }
    );

    if (result.modifiedCount > 0) {
      console.log('\n✅ User updated to admin successfully!');
      console.log(`   Email: ${email}`);
      console.log(`   New Role: admin`);
      console.log('\n🎉 User can now access admin dashboard!');
    } else {
      console.log('\n⚠️  User was already admin or update failed.');
    }

  } catch (error) {
    console.error('❌ Error updating user:', error.message);
    process.exit(1);
  } finally {
    await client.close();
    rl.close();
    console.log('\n🔌 Connection closed.');
  }
}

// Run the script
updateToAdmin();
