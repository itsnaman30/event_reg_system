# Event Attendance & Registration System

A comprehensive web-based system for managing event registration and attendance tracking using QR codes.

## Features

### 🎫 Registration System
- User-friendly registration form with name and email
- Automatic generation of unique registration IDs
- QR code generation for each participant
- Downloadable QR codes

### 📱 QR Code Scanner
- Web-based QR code scanner using device camera
- Manual registration ID input option
- Real-time attendance marking
- Duplicate prevention
- Recent check-ins log

### 📊 Admin Dashboard
- Live attendance tracking with real-time updates
- Statistics overview (Total, Present, Absent)
- Interactive attendance chart
- Participant management table with search
- Excel export functionality
- WebSocket-based live notifications

### 📈 Data Management
- SQLite database for data storage
- Excel export with attendance reports
- Timestamp tracking for all check-ins
- Comprehensive participant data

## Technology Stack

### Backend
- **Node.js** with Express.js framework
- **SQLite3** for database management
- **Socket.IO** for real-time communication
- **QRCode** library for QR code generation
- **ExcelJS** for Excel export functionality
- **UUID** for unique ID generation
- **Moment.js** for date/time handling

### Frontend
- **HTML5** with responsive design
- **Bootstrap 5** for UI components
- **Font Awesome** icons
- **Chart.js** for data visualization
- **Html5-QRCode** library for scanning
- **Socket.IO Client** for real-time updates

## Installation & Setup

### Local Development

1. **Clone the Repository**
   ```bash
   git clone <your-github-repo-url>
   cd event-attendance-system
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup (Optional)**
   ```bash
   cp .env.example .env
   # Edit .env file if needed
   ```

4. **Start the Server**
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

5. **Access the Application**
   - Main Registration: `http://localhost:3000`
   - QR Scanner: `http://localhost:3000/scanner`
   - Admin Dashboard: `http://localhost:3000/admin`

## Deployment Options

### 🚀 Railway (Recommended)

1. Fork this repository to your GitHub account
2. Visit [Railway.app](https://railway.app)
3. Click "Deploy from GitHub repo"
4. Select your forked repository
5. Railway will automatically detect the `railway.json` and deploy

### 🌐 Render

1. Fork this repository to your GitHub account
2. Visit [Render.com](https://render.com)
3. Click "New Web Service"
4. Connect your GitHub repository
5. Render will use the `render.yaml` configuration

### ⚡ Vercel

1. Fork this repository to your GitHub account
2. Visit [Vercel.com](https://vercel.com)
3. Click "New Project"
4. Import your GitHub repository
5. Vercel will use the `vercel.json` configuration

### 🐳 Docker Deployment

1. **Build the Docker image:**
   ```bash
   docker build -t event-attendance-system .
   ```

2. **Run the container:**
   ```bash
   docker run -p 3000:3000 event-attendance-system
   ```

### 📋 Manual Server Deployment

1. **Clone on your server:**
   ```bash
   git clone <your-github-repo-url>
   cd event-attendance-system
   ```

2. **Install dependencies:**
   ```bash
   npm install --production
   ```

3. **Set environment variables:**
   ```bash
   export PORT=3000
   export NODE_ENV=production
   ```

4. **Start with PM2 (recommended):**
   ```bash
   npm install -g pm2
   pm2 start server.js --name "event-attendance"
   ```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment mode | `development` |
| `DB_PATH` | Custom database path | `./event_attendance.db` |
| `LOG_LEVEL` | Logging level | `info` |

## API Endpoints

### Registration
- `POST /api/register` - Register a new participant
- `GET /api/participants` - Get all participants with attendance status

### Attendance
- `POST /api/attendance` - Mark attendance using registration ID
- `GET /api/stats` - Get attendance statistics

### Export
- `GET /api/export` - Download Excel report with attendance data

## Database Schema

### Participants Table
- `id` - Primary key
- `registration_id` - Unique registration identifier
- `name` - Participant name
- `email` - Participant email
- `qr_code` - Base64 encoded QR code
- `created_at` - Registration timestamp

### Attendance Table
- `id` - Primary key
- `registration_id` - Foreign key to participants
- `timestamp` - Check-in timestamp

## Usage Guide

### For Participants
1. Visit the registration page
2. Fill in name and email
3. Download or save the generated QR code
4. Present QR code at the event for check-in

### For Event Staff
1. Use the scanner page to mark attendance
2. Scan QR codes or manually enter registration IDs
3. View real-time check-in confirmations

### For Administrators
1. Access the admin dashboard for overview
2. Monitor live attendance statistics
3. Export attendance data to Excel
4. Search and filter participant records

## Features Highlights

### Security & Validation
- Input validation for all forms
- Duplicate attendance prevention
- Error handling for invalid QR codes
- Database transaction safety

### User Experience
- Responsive design for mobile and desktop
- Real-time feedback and notifications
- Intuitive navigation between sections
- Modern, professional UI design

### Performance
- Efficient database queries
- Optimized QR code generation
- Real-time updates without page refresh
- Minimal resource usage

## Sample Data

The system automatically creates the database structure on first run. You can test with sample registrations and attendance marking.

## Troubleshooting

### Camera Access Issues
- Ensure HTTPS is used for camera access (or localhost)
- Grant camera permissions in browser
- Check if camera is being used by other applications

### Database Issues
- Database file is created automatically in the project root
- Ensure write permissions in the project directory

### Port Conflicts
- Default port is 3000, change in server.js if needed
- Ensure no other services are using the same port

## Future Enhancements

- Email notifications for registration
- Bulk registration import
- Advanced reporting and analytics
- Mobile app for scanning
- Integration with external event platforms

## License

This project is open source and available under the MIT License.
