const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const QRCode = require('qrcode');
const cors = require('cors');
const bodyParser = require('body-parser');
const ExcelJS = require('exceljs');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Load environment variables
require('dotenv').config();

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(__dirname));

// Initialize SQLite Database
const db = new sqlite3.Database('./event_attendance.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

// Create database tables
function initializeDatabase() {
  // Participants table
  db.run(`CREATE TABLE IF NOT EXISTS participants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    registration_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    qr_code TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Attendance table
  db.run(`CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    registration_id TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (registration_id) REFERENCES participants (registration_id)
  )`);

  console.log('Database tables initialized');
}

// Socket.io connection for real-time updates
io.on('connection', (socket) => {
  console.log('Admin connected to real-time dashboard');
  
  socket.on('disconnect', () => {
    console.log('Admin disconnected from dashboard');
  });
});

// API Routes

// Register participant
app.post('/api/register', async (req, res) => {
  try {
    const { name, email } = req.body;
    
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    // Generate unique registration ID
    const registrationId = uuidv4();
    
    // Generate QR code data (registration ID)
    const qrCodeData = await QRCode.toDataURL(registrationId);
    
    // Insert participant into database
    db.run(
      'INSERT INTO participants (registration_id, name, email, qr_code) VALUES (?, ?, ?, ?)',
      [registrationId, name, email, qrCodeData],
      function(err) {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Failed to register participant' });
        }
        
        res.json({
          success: true,
          registrationId: registrationId,
          qrCode: qrCodeData,
          message: 'Registration successful'
        });
      }
    );
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark attendance
app.post('/api/attendance', (req, res) => {
  try {
    const { registrationId } = req.body;
    
    if (!registrationId) {
      return res.status(400).json({ error: 'Registration ID is required' });
    }

    // Check if participant exists
    db.get(
      'SELECT * FROM participants WHERE registration_id = ?',
      [registrationId],
      (err, participant) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Database error' });
        }
        
        if (!participant) {
          return res.status(404).json({ error: 'Participant not found' });
        }

        // Check if already marked attendance
        db.get(
          'SELECT * FROM attendance WHERE registration_id = ?',
          [registrationId],
          (err, attendance) => {
            if (err) {
              console.error('Database error:', err);
              return res.status(500).json({ error: 'Database error' });
            }
            
            if (attendance) {
              return res.status(400).json({ 
                error: 'Attendance already marked',
                timestamp: attendance.timestamp
              });
            }

            // Mark attendance
            db.run(
              'INSERT INTO attendance (registration_id) VALUES (?)',
              [registrationId],
              function(err) {
                if (err) {
                  console.error('Database error:', err);
                  return res.status(500).json({ error: 'Failed to mark attendance' });
                }
                
                const attendanceData = {
                  registrationId: registrationId,
                  name: participant.name,
                  email: participant.email,
                  timestamp: moment().format('YYYY-MM-DD HH:mm:ss')
                };
                
                // Emit real-time update to admin dashboard
                io.emit('attendance_marked', attendanceData);
                
                res.json({
                  success: true,
                  message: 'Attendance marked successfully',
                  participant: {
                    name: participant.name,
                    email: participant.email
                  },
                  timestamp: attendanceData.timestamp
                });
              }
            );
          }
        );
      }
    );
  } catch (error) {
    console.error('Attendance error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all participants with attendance status
app.get('/api/participants', (req, res) => {
  const query = `
    SELECT 
      p.registration_id,
      p.name,
      p.email,
      p.created_at,
      CASE WHEN a.timestamp IS NOT NULL THEN 'Present' ELSE 'Absent' END as status,
      a.timestamp as attendance_time
    FROM participants p
    LEFT JOIN attendance a ON p.registration_id = a.registration_id
    ORDER BY p.created_at DESC
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    res.json(rows);
  });
});

// Export attendance to Excel
app.get('/api/export', async (req, res) => {
  try {
    const query = `
      SELECT 
        p.name,
        p.email,
        p.registration_id,
        CASE WHEN a.timestamp IS NOT NULL THEN 'Present' ELSE 'Absent' END as status,
        a.timestamp
      FROM participants p
      LEFT JOIN attendance a ON p.registration_id = a.registration_id
      ORDER BY p.name
    `;
    
    db.all(query, [], async (err, rows) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
      
      // Create Excel workbook
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Attendance Report');
      
      // Add headers
      worksheet.columns = [
        { header: 'Name', key: 'name', width: 20 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Registration ID', key: 'registration_id', width: 40 },
        { header: 'Status', key: 'status', width: 15 },
        { header: 'Timestamp', key: 'timestamp', width: 20 }
      ];
      
      // Add data
      rows.forEach(row => {
        worksheet.addRow({
          name: row.name,
          email: row.email,
          registration_id: row.registration_id,
          status: row.status,
          timestamp: row.timestamp ? moment(row.timestamp).format('YYYY-MM-DD HH:mm:ss') : 'N/A'
        });
      });
      
      // Style the header row
      worksheet.getRow(1).font = { bold: true };
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };
      
      // Set response headers
      const filename = `attendance_report_${moment().format('YYYY-MM-DD_HH-mm-ss')}.xlsx`;
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      
      // Write to response
      await workbook.xlsx.write(res);
      res.end();
    });
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Failed to export data' });
  }
});

// Get attendance statistics
app.get('/api/stats', (req, res) => {
  const queries = {
    total: 'SELECT COUNT(*) as count FROM participants',
    present: 'SELECT COUNT(*) as count FROM attendance',
    absent: `SELECT COUNT(*) as count FROM participants p 
             LEFT JOIN attendance a ON p.registration_id = a.registration_id 
             WHERE a.registration_id IS NULL`
  };
  
  const stats = {};
  let completed = 0;
  
  Object.keys(queries).forEach(key => {
    db.get(queries[key], [], (err, row) => {
      if (err) {
        console.error(`Error getting ${key} stats:`, err);
        stats[key] = 0;
      } else {
        stats[key] = row.count;
      }
      
      completed++;
      if (completed === Object.keys(queries).length) {
        res.json(stats);
      }
    });
  });
});

// Serve static files
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});

app.get('/scanner', (req, res) => {
  res.sendFile(path.join(__dirname, 'scanner.html'));
});

// Start server
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down server...');
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err.message);
    } else {
      console.log('Database connection closed');
    }
    process.exit(0);
  });
});
