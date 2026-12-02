/**
 * Script to create an admin user in MongoDB
 * 
 * Usage:
 *   node scripts/create-admin.js
 * 
 * Or with environment variables:
 *   MONGODB_URI="your-connection-string" node scripts/create-admin.js
 */

const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
const readline = require('readline');

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error('❌ Error: MONGODB_URI is not defined');
  console.log('Please set MONGODB_URI environment variable or update this script');
  process.exit(1);
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function createAdmin() {
  const client = new MongoClient(uri);

  try {
    console.log('🔌 Connecting to MongoDB...');
    await client.connect();
    console.log('✅ Connected to MongoDB');

    const db = client.db('verifyme');
    const users = db.collection('users');

    // Get user input
    console.log('\n📝 Enter admin user details:');
    const email = await question('Email: ');
    const username = await question('Username: ');
    const password = await question('Password: ');

    if (!email || !username || !password) {
      console.error('❌ All fields are required!');
      process.exit(1);
    }

    // Check if user already exists
    const existingUser = await users.findOne({ email });
    if (existingUser) {
      console.log('\n⚠️  User already exists with this email.');
      const update = await question('Do you want to update this user to admin? (y/n): ');
      
      if (update.toLowerCase() === 'y') {
        // Update existing user to admin
        await users.updateOne(
          { email },
          { $set: { role: 'admin' } }
        );
        console.log('✅ User updated to admin successfully!');
      } else {
        console.log('❌ Operation cancelled.');
      }
      return;
    }

    // Hash password
    console.log('\n🔐 Hashing password...');
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create admin user
    console.log('👤 Creating admin user...');
    const result = await users.insertOne({
      username,
      email,
      password: hashedPassword,
      role: 'admin',
      createdAt: new Date()
    });

    console.log('\n✅ Admin user created successfully!');
    console.log(`   User ID: ${result.insertedId}`);
    console.log(`   Email: ${email}`);
    console.log(`   Username: ${username}`);
    console.log(`   Role: admin`);
    console.log('\n🎉 You can now login with this account!');

  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    process.exit(1);
  } finally {
    await client.close();
    rl.close();
    console.log('\n🔌 Connection closed.');
  }
}

// Run the script
createAdmin();
