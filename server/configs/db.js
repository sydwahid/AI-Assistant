import mongoose from 'mongoose';

const buildMongoUri = (rawUri) => {
    const trimmed = (rawUri || 'mongodb://localhost:27017').trim();
    const [base, query] = trimmed.split('?');
    const cleanBase = base.replace(/\/+$/, '');
    const hasDbPath = /^mongodb(\+srv)?:\/\/[^/]+\/[^/]+/.test(cleanBase);
    const uriWithDb = hasDbPath ? cleanBase : `${cleanBase}/quickgpt`;
    return query ? `${uriWithDb}?${query}` : uriWithDb;
};

const connectDB = async () => {
    try {
        mongoose.connection.on('connected', () => console.log('Database connected'));
        if (!process.env.MONGODB_URI) {
            console.warn('MONGODB_URI is not set. Falling back to mongodb://localhost:27017/quickgpt\nCreate a server/.env file to set it explicitly.');
        }
        await mongoose.connect(buildMongoUri(process.env.MONGODB_URI));
    } catch (error) {
        console.log('MongoDB connection error:', error.message);
        if (process.env.NODE_ENV === 'production') {
            throw error;
        }
        console.log('Continuing without database connection. Some features may be disabled.');
    }
};

export default connectDB;