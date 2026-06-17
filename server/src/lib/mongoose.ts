import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || '';

export async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log('\x1b[32m✅ Database connected (MongoDB)\x1b[0m');
  } catch (err: any) {
    console.error('\x1b[31m❌ Database connection failed:\x1b[0m', err.message);
    process.exit(1);
  }
}

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  MongoDB disconnected');
});

export default mongoose;
