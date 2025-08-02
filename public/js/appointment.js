// public/js/appointment.js
document.getElementById('appointmentForm').addEventListener('submit', function (e) {
  e.preventDefault();

  const formData = new FormData(this);
  const data = Object.fromEntries(formData.entries());

  console.log('Form Data:', data);

  fetch('/api/appointments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
    .then(res => res.json())
    .then(response => {
      alert(response.message);  // Shows "Appointment submitted successfully!"
      this.reset();             // Clear the form (optional, if you'd like to keep it clear)
    })
    .catch(err => {
      console.error('Error submitting appointment:', err);
      alert('❌ There was a problem submitting the appointment.');
    });
});


function toggleChatbot() {
  const modal = document.getElementById('chatbotModal');
  modal.classList.toggle('hidden');
}

function handleKey(event) {
  if (event.key === 'Enter') {
    sendMessage();
  }
}

function sendMessage() {
  const input = document.getElementById('userInput');
  const message = input.value.trim();
  if (message === '') return;

  const chatLog = document.getElementById('chatLog');

  // User message
  const userDiv = document.createElement('div');
  userDiv.className = 'user-msg';
  userDiv.textContent = message;
  chatLog.appendChild(userDiv);

  input.value = '';
  chatLog.scrollTop = chatLog.scrollHeight;

  // Simulated AI reply (You can replace this with real AI API)
  setTimeout(() => {
    const botDiv = document.createElement('div');
    botDiv.className = 'bot-msg';
    botDiv.textContent = getBotReply(message);
    chatLog.appendChild(botDiv);
    chatLog.scrollTop = chatLog.scrollHeight;
  }, 600);
}

function getBotReply(message) {
  const msg = message.toLowerCase();

  // ✅ Enhanced logic to detect symptoms and provide feedback
  if (msg.includes('chest pain')) {
    return '⚠️ Possible Condition: Heart-related issue (e.g., angina, heart attack). Please select "Critical" priority.';
  }
  if (msg.includes('fever') && msg.includes('cough')) {
    return '🤒 Possible Condition: Flu or respiratory infection. Recommended Priority: High.';
  }
  if (msg.includes('fever')) {
    return '🌡️ Possible Condition: Viral infection. Recommended Priority: Medium to High based on severity.';
  }
  if (msg.includes('headache')) {
    return '🧠 Possible Condition: Migraine or tension headache. Recommended Priority: Medium.';
  }
  if (msg.includes('fatigue')) {
    return '😴 Possible Condition: Fatigue or chronic condition. Recommended Priority: Low to Medium.';
  }
  if (msg.includes('nausea') || msg.includes('vomiting')) {
    return '🤢 Possible Condition: Gastrointestinal issue. Recommended Priority: Medium.';
  }
  if (msg.includes('cough')) {
    return '😷 Possible Condition: Respiratory illness. Recommended Priority: Medium to High.';
  }

  // ✅ Default message
  return "🩺 Thank you. Please continue describing your symptoms. I’ll help determine the possible illness and priority level.";
}

