# Notescape - Student Note Sharing Platform

Notescape is a MERN stack application that allows students to upload, share, and access classwork and notes online. Students can discover quality study materials, connect with peers, and build their academic reputation.

## Features

- 📝 **Upload & Share Notes**: Students can upload various file types (PDF, Word, PowerPoint, etc.)
- 🔍 **Advanced Search**: Find notes by subject, university, course, year, and more
- 👤 **User Profiles**: View user profiles with their uploaded notes and reputation
- ❤️ **Like & Comment**: Interact with notes through likes and comments
- 📊 **Dashboard**: Track your uploads, downloads, and statistics
- 🔐 **Authentication**: Secure user registration and login
- 📱 **Responsive Design**: Works on desktop and mobile devices

## Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication
- **Multer** - File upload handling
- **bcryptjs** - Password hashing

### Frontend
- **React** - UI library
- **React Router** - Client-side routing
- **React Query** - Data fetching and caching
- **React Hot Toast** - Notifications
- **Axios** - HTTP client
- **React Dropzone** - File upload component

## Prerequisites

Before running this application, make sure you have the following installed:

- **Node.js** (version 14 or higher)
- **npm** or **yarn**
- **MongoDB** (running locally or MongoDB Atlas)
- **Git**

## Installation & Setup

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd "Notescape 2.0"
```

### 2. Backend Setup

Navigate to the backend directory:
```bash
cd backend
```

Install dependencies:
```bash
npm install
```

Create environment file:
```bash
copy .env.example .env
```

Edit the `.env` file with your configuration:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/notescape
JWT_SECRET=your_very_long_and_secure_jwt_secret_key_here
JWT_EXPIRE=7d
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./uploads
CLIENT_URL=http://localhost:3000
```

### 3. Frontend Setup

Open a new terminal and navigate to the frontend directory:
```bash
cd frontend
```

Install dependencies:
```bash
npm install
```

### 4. Database Setup

Make sure MongoDB is running on your system. If you're using MongoDB locally:

**Windows:**
```bash
mongod
```

**macOS/Linux:**
```bash
sudo service mongod start
```

Or use MongoDB Atlas (cloud) by updating the `MONGODB_URI` in your `.env` file.

## Running the Application

### Method 1: Run Both Servers Separately

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```
The backend will start on http://localhost:5000

**Terminal 2 - Frontend:**
```bash
cd frontend
npm start
```
The frontend will start on http://localhost:3000

### Method 2: Using Tasks (Recommended)

I'll create npm scripts to run both servers with one command.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile

### Notes
- `GET /api/notes` - Get all notes (with filtering)
- `GET /api/notes/:id` - Get single note
- `POST /api/notes` - Create new note
- `PUT /api/notes/:id` - Update note
- `DELETE /api/notes/:id` - Delete note
- `POST /api/notes/:id/like` - Like/unlike note
- `POST /api/notes/:id/comment` - Add comment
- `POST /api/notes/:id/download` - Increment download count

### Users
- `GET /api/users/profile/:id` - Get user profile
- `GET /api/users/my-notes` - Get current user's notes
- `GET /api/users/favorites` - Get user's favorite notes
- `POST /api/users/favorites/:noteId` - Add/remove favorite
- `GET /api/users/dashboard` - Get dashboard data

## File Upload Support

The application supports the following file types:
- PDF documents
- Microsoft Word documents (.doc, .docx)
- Microsoft PowerPoint presentations (.ppt, .pptx)
- Microsoft Excel spreadsheets (.xls, .xlsx)
- Text files (.txt)
- Images (.jpg, .jpeg, .png, .gif)
- Archive files (.zip, .rar)

Maximum file size: 10MB per file
Maximum files per upload: 5 files

## Project Structure

```
Notescape 2.0/
├── backend/
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── middleware/      # Custom middleware
│   ├── uploads/         # Uploaded files storage
│   ├── server.js        # Express server
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/  # Reusable components
│   │   ├── pages/       # Page components
│   │   ├── context/     # React context
│   │   ├── utils/       # Utility functions
│   │   └── index.js
│   └── package.json
└── README.md
```

## Environment Variables

### Backend (.env)
- `NODE_ENV` - Environment (development/production)
- `PORT` - Server port (default: 5000)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `JWT_EXPIRE` - JWT token expiration time
- `MAX_FILE_SIZE` - Maximum file upload size
- `UPLOAD_PATH` - File upload directory
- `CLIENT_URL` - Frontend URL for CORS

## Development

### Backend Development
```bash
cd backend
npm run dev  # Uses nodemon for auto-restart
```

### Frontend Development
```bash
cd frontend
npm start    # React development server
```

## Building for Production

### Backend
```bash
cd backend
npm start
```

### Frontend
```bash
cd frontend
npm run build
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

If you encounter any issues or have questions, please create an issue in the repository.

---

**Happy Learning! 📚✨**
