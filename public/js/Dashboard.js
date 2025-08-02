document.addEventListener('DOMContentLoaded', () => {
  let appointments = [];

  // Fetch all appointments from the server
  function fetchAppointments() {
    fetch('/api/appointments')
      .then(res => res.json())
      .then(data => {
        appointments = data;
        updateTable(data);
        updateStats(data);
        updateVisualization(data);  // Update queue visualization for priority groups
      })
      .catch(err => console.error('Error loading appointments:', err));
  }

  // Update the main table of patients
  function updateTable(data) {
  const tableBody = document.querySelector('.queue-table tbody');
  tableBody.innerHTML = '';

  data.forEach((appt, index) => {
    const fullName = `${appt.firstName} ${appt.lastName}`;
    const initials = appt.firstName.charAt(0).toUpperCase() + appt.lastName.charAt(0).toUpperCase();
    const priorityClass = appt.priority?.toLowerCase() || 'low';
    const priorityLabel = appt.priority || 'Low';
    const arrivalTime = appt.time;
    const department = appt.department;

    const row = document.createElement('tr');
    row.innerHTML = `
      <td>
        <div class="patient-info">
          <div class="patient-avatar">${initials}</div>
          <div>
            <div class="patient-name">${fullName}</div>
            <div class="patient-id">ID: P-${10000 + index}</div>
          </div>
        </div>
      </td>
      <td>
        <select class="priority-dropdown" data-id="${appt.id}">
          <option value="Critical" ${priorityLabel === 'Critical' ? 'selected' : ''}>Critical</option>
          <option value="High" ${priorityLabel === 'High' ? 'selected' : ''}>High</option>
          <option value="Medium" ${priorityLabel === 'Medium' ? 'selected' : ''}>Medium</option>
          <option value="Low" ${priorityLabel === 'Low' ? 'selected' : ''}>Low</option>
        </select>
      </td>
      <td>${arrivalTime}</td>
      <td>Just now</td>
      <td>${department}</td>
      <td><button class="action-btn attend-btn" data-id="${appt.id}">Attend</button></td>
    `;
    tableBody.appendChild(row);

    // ✅ ADDED: Add event listener to each priority dropdown
    document.querySelectorAll('.priority-dropdown').forEach(dropdown => {
      dropdown.addEventListener('change', (e) => {
        const newPriority = e.target.value;
        const apptId = e.target.getAttribute('data-id');

        fetch(`/api/appointments/${apptId}/priority`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ priority: newPriority })
        })
        .then(res => res.json())
        .then(() => {
          fetchAppointments(); // ✅ Refresh table & visualization
        })
        .catch(err => console.error('Error updating priority:', err));
      });
    });
  });

    // Add event listeners to all Attend buttons
    document.querySelectorAll('.attend-btn').forEach(btn => {
      btn.addEventListener('click', handleAttend);
    });
  }
      


  // Update the statistics on the dashboard
  function updateStats(data) {
    const totalPatients = data.length;
    const servedPatients = data.filter(p => p.status === 'served').length;
    const waitingPatients = totalPatients - servedPatients;
    const criticalCases = data.filter(p => p.priority?.toLowerCase() === 'critical' && (!p.status || p.status !== 'served')).length;

    document.querySelector('.stat-card:nth-child(1) h3').textContent = totalPatients;
    document.querySelector('.stat-card:nth-child(2) h3').textContent = servedPatients;
    document.querySelector('.stat-card:nth-child(3) h3').textContent = waitingPatients;
    document.querySelector('.stat-card:nth-child(4) h3').textContent = criticalCases;
  }

  // Update the queue visualization by priority
  function updateVisualization(data) {
    const priorityGroups = {
      critical: document.querySelector('.queue-column:nth-child(1) .queue-items'),
      high: document.querySelector('.queue-column:nth-child(2) .queue-items'),
      medium: document.querySelector('.queue-column:nth-child(3) .queue-items'),
      low: document.querySelector('.queue-column:nth-child(4) .queue-items')
    };

    const groupedPatients = {
      critical: [],
      high: [],
      medium: [],
      low: []
    };

    // Group patients by priority
    data.forEach((appt) => {
      const priority = appt.priority?.toLowerCase() || 'low';
      if (groupedPatients[priority]) {
        groupedPatients[priority].push(appt);
      }
    });

    // Clear existing queue items before appending new ones
    Object.keys(priorityGroups).forEach(priority => {
      priorityGroups[priority].innerHTML = '';  // Clear previous items
    });

    // Append patients under each priority section
    Object.keys(groupedPatients).forEach(priority => {
      groupedPatients[priority].forEach(appt => {
        const initials = appt.firstName.charAt(0).toUpperCase() + appt.lastName.charAt(0).toUpperCase();
        const item = document.createElement('div');
        item.classList.add('queue-item', priority);
        item.innerHTML = `
          <div class="queue-item-info">
            <div class="queue-item-avatar">${initials}</div>
            <div class="queue-item-details">
              <h4>${appt.firstName} ${appt.lastName}</h4>
              <p>${appt.department} • ID: P-${appt.id}</p>
            </div>
          </div>
          <div class="queue-item-time">Waiting: Just now</div>
        `;
        priorityGroups[priority].appendChild(item);
      });

      // Update the count of patients in the queue section
      document.querySelector(`.queue-column:nth-child(${['critical', 'high', 'medium', 'low'].indexOf(priority) + 1}) .queue-column-header .queue-count`).textContent = `${groupedPatients[priority].length} patients`;
    });
  }

  // Handle Attend button click
  function handleAttend(e) {
    const patientId = e.target.dataset.id;

    fetch(`/api/appointments/attend/${patientId}`, { method: 'POST' })
      .then(res => res.json())
      .then(data => {
        console.log('Patient attended:', data);
        fetchAppointments(); // Refresh table and visualization
      })
      .catch(err => console.error('Error attending patient:', err));
  }

  // Handle Priority Tab Filtering
  document.querySelectorAll('.priority-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.priority-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const selected = tab.textContent.trim().toLowerCase();
      let filtered = [];

      if (selected === 'all patients') {
        filtered = appointments;
      } else {
        filtered = appointments.filter(p => (p.priority || '').toLowerCase() === selected);
      }
      updateTable(filtered);
      updateVisualization(filtered);
    });
  });

  // Handle Add Patient
  document.querySelector('.section-header button').addEventListener('click', () => {
    window.location.href = '/'; // Redirect to add patient form
  });

  fetchAppointments();  // Fetch initial appointments when page loads
});

//Log-in and Sign-up
// Check authentication
function checkAuth() {
  const user = JSON.parse(sessionStorage.getItem('currentUser'));
  if (!user) {
      window.location.href = 'login.html';
  }
}

// Logout handler
document.getElementById('logoutBtn').addEventListener('click', () => {
  sessionStorage.removeItem('currentUser');
  window.location.href = 'login.html';
});

// Check authentication on page load
checkAuth();


// Append patients under each priority section
Object.keys(groupedPatients).forEach(priority => {
  groupedPatients[priority].forEach(appt => {
    const initials = appt.firstName.charAt(0).toUpperCase() + appt.lastName.charAt(0).toUpperCase();
    const item = document.createElement('div');
    item.classList.add('queue-item', priority);
    item.innerHTML = `
      <div class="queue-item-info">
        <div class="queue-item-avatar">${initials}</div>
        <div class="queue-item-details">
          <h4>${appt.firstName} ${appt.lastName}</h4>
          <p>${appt.department} • ID: P-${appt.id}</p>
        </div>
      </div>
      <div class="queue-item-time">Waiting: Just now</div>
    `;
    priorityGroups[priority].appendChild(item);
  });

  // Update the count of patients in the queue section
  const columnIndex = ['critical', 'high', 'medium', 'low'].indexOf(priority) + 1;
  const countText = `${groupedPatients[priority].length} patient${groupedPatients[priority].length !== 1 ? 's' : ''}`;
  document.querySelector(`.queue-column:nth-child(${columnIndex}) .queue-count`).textContent = countText;
});
