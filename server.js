const express = require('express');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const app = express();

// 1. Middleware
app.use(bodyParser.json());
app.use(express.static('public')); // serve static files (html, js, css)

// 2. Connect to TWO SQLite Databases
const appointmentDB = new sqlite3.Database('./appointments.db', (err) => {
  if (err) return console.error('❌ appointments.db connection error:', err.message);
  console.log('✅ Connected to appointments.db');
});

const userDB = new sqlite3.Database('./user.db', (err) => {
  if (err) return console.error('❌ user.db connection error:', err.message);
  console.log('✅ Connected to user.db');
});

// 3. Middleware for form submission (appointments)
app.post('/api/appointments', (req, res) => {
  const data = req.body;

  // 👉 Automatically generate current date and time
  const now = new Date();
  const currentDate = now.toISOString().split('T')[0]; // "YYYY-MM-DD"
  const currentTime = now.toTimeString().split(' ')[0]; // "HH:MM:SS"

  const stmt = `
    INSERT INTO patient 
    (firstName, lastName, email, phone, date, time, department, symptoms, priority)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  appointmentDB.run(stmt, [
    data.firstName,
    data.lastName,
    data.email,
    data.phone,
    currentDate,   // ✅ use server-generated date
    currentTime,   // ✅ use server-generated time
    data.department,
    data.symptoms,
    data.priority
  ], function (err) {
    if (err) {
      console.error('❌ Error saving appointment:', err.message);
      return res.status(500).json({ message: 'Error saving appointment', error: err.message });
    }

    console.log('✅ Appointment saved with ID:', this.lastID);

    // ✅ Send dynamic email with auto-filled date/time
    sendEmailNotification(
      data.email,
      'Appointment Confirmation - Gregorio Lluch Memorial Hospital',
      `Dear ${data.firstName} ${data.lastName},

Your appointment has been successfully scheduled. Please find the details below:

📅 Date: ${currentDate}
⏰ Time: ${currentTime}
🏥 Department: ${data.department}
📝 Reported Symptoms: ${data.symptoms}
📌 Priority Level: ${data.priority.toUpperCase()}

Please proceed to the **Gregorio Lluch Memorial Hospital - Outpatient Department (OPD)** now. Make sure to bring any necessary identification or previous medical records.

If you have any questions or need to reschedule, feel free to contact our helpdesk.

Thank you and we look forward to assisting you!

Sincerely,  
Gregorio Lluch Memorial Hospital  
Outpatient Department`
    );

    res.json({ message: 'Appointment submitted successfully!', id: this.lastID });
  });
});



// 4. API to handle login (users)
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;

  console.log('Login attempt with email:', email, 'and password:', password);

  userDB.get(`SELECT * FROM users WHERE email = ?`, [email], (err, row) => {
    if (err) {
      console.error('❌ Login error:', err.message);
      return res.status(500).json({ message: 'Internal server error', error: err.message });
    }
    if (!row) {
      console.log('No user found for email:', email);
      return res.status(401).json({ message: 'Invalid email or password!' });
    }

    console.log('User record found:', row);

    if (row.password === password) {
      return res.json({ message: 'Login successful!' });
    } else {
      console.log('Password mismatch for email:', email);
      return res.status(401).json({ message: 'Invalid email or password!' });
    }
  });
});

// 5. GET: Fetch all patients
app.get('/api/appointments', (req, res) => {
  appointmentDB.all('SELECT * FROM patient ORDER BY date, time', [], (err, rows) => {
    if (err) {
      console.error('❌ Error fetching patients:', err.message);
      return res.status(500).json({ message: 'Error fetching patients', error: err.message });
    }
    res.json(rows);
  });
});

// 6. Routes for serving HTML files
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/appointment.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/dashboard.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/login.html'));
});

// 7. POST: Attend patient
app.post('/api/appointments/attend/:id', (req, res) => {
  const { id } = req.params;

  appointmentDB.run(`UPDATE patient SET status = 'served' WHERE id = ?`, [id], function (err) {
    if (err) {
      console.error('❌ Error updating patient:', err.message);
      return res.status(500).json({ message: 'Error attending patient', error: err.message });
    }
    res.json({ message: 'Patient attended successfully!' });
  });
});

// ✅ ADD THIS RIGHT AFTER
app.post('/api/appointments/:id/priority', (req, res) => {
  const { id } = req.params;
  const { priority } = req.body;

  const sql = `UPDATE patient SET priority = ? WHERE id = ?`;

  appointmentDB.run(sql, [priority, id], function (err) {
    if (err) {
      console.error('❌ Error updating priority:', err.message);
      return res.status(500).json({ message: 'Error updating priority', error: err.message });
    }

    console.log(`✅ Priority updated for patient ID ${id} to ${priority}`);
    res.json({ message: 'Priority updated successfully' });
  });
});

// 8. Start server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});


//MAILER

const nodemailer = require('nodemailer');

// Setup mail transporter (use a real email service in production)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'ryanrecososa16@gmail.com',        // Your Gmail
    pass: 'ehdb dfso wggi dpnf'       // Use App Password if 2FA is enabled
  }
});

// Function to send email
function sendEmailNotification(to, subject, text) {
  const mailOptions = {
    from: 'ryanrecososa16@gmail.com',
    to,
    subject,
    text
  };

  transporter.sendMail(mailOptions, (err, info) => {
    if (err) {
      return console.error('❌ Email error:', err.message);
    }
    console.log('✅ Email sent:', info.response);
  });
}
