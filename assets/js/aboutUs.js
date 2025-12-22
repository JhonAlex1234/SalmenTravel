// EmailJS configuration (replace with your actual credentials)
const EMAILJS_USER_ID = 'HqNmxUPzCr_nbTFjX';
const EMAILJS_SERVICE_ID = 'service_lsbaett'; 
const EMAILJS_TEAM_TEMPLATE_ID = 'template_f9o5ko9';
const EMAILJS_CLIENT_TEMPLATE_ID = 'template_phu1crw';

// DOM elements
const contactForm = document.getElementById('contact-form');
const formStatus = document.getElementById('form-status');
const submitBtn = document.getElementById('submit-btn');

// Initialize form
document.addEventListener('DOMContentLoaded', () => {
    if (contactForm) {
        setupForm();
    }
});

function setupForm() {
    contactForm.addEventListener('submit', handleFormSubmit);
}

async function handleFormSubmit(event) {
    event.preventDefault();
    
    // Disable submit button to prevent multiple submissions
    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando...';
    formStatus.textContent = '';
    formStatus.className = '';
    
    try {
        // Get form data
        const formData = {
            name: document.getElementById('name').value.trim(),
            surname: document.getElementById('surname').value.trim(),
            email: document.getElementById('email').value.trim(),
            message: document.getElementById('message').value.trim()
        };
        
        // Validate form data
        if (!validateFormData(formData)) {
            throw new Error('Por favor, completa todos los campos correctamente.');
        }
        
        // Send emails
        await Promise.all([
            sendEmailToTeam(formData),
            sendEmailToClient(formData)
        ]);
        
        // Success
        showFormStatus('✅ ¡Mensaje enviado con éxito! Hemos recibido tu consulta y te responderemos pronto.', 'success');
        contactForm.reset();
        
    } catch (error) {
        // Error
        console.error('Error sending email:', error);
        showFormStatus(`❌ Error: ${error.message}. Por favor, inténtalo de nuevo.`, 'error');
    } finally {
        // Re-enable submit button
        submitBtn.disabled = false;
        submitBtn.textContent = 'Enviar Mensaje';
    }
}

function validateFormData(data) {
    // Basic validation
    if (!data.name || !data.surname || !data.email || !data.message) {
        return false;
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
        return false;
    }
    
    return true;
}

async function sendEmailToTeam(formData) {
    const emailData = {
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEAM_TEMPLATE_ID,
        user_id: EMAILJS_USER_ID,
        template_params: {
            from_name: `${formData.name} ${formData.surname}`,  // {{from_name}} in template
            from_email: formData.email,                        // {{from_email}} in template
            message: formData.message,                         // {{message}} in template
            date: new Date().toLocaleDateString('es-ES'),      // {{date}} in template
            time: new Date().toLocaleTimeString('es-ES'),      // {{time}} in template
            team_email: 'albamaria.ruiz@students.salle.url.edu' // {{team_email}} in template
            // Note: The recipient is already set in the EmailJS template settings
            // The team_email variable is just for display in the email body
        }
    };
    
    return sendEmail(emailData);
}

async function sendEmailToClient(formData) {
    const emailData = {
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_CLIENT_TEMPLATE_ID,
        user_id: EMAILJS_USER_ID,
        template_params: {
            name: formData.name,  // {{name}} in template (first name only)
            to_email: formData.email,  // This is used by EmailJS to send to the client
            // Note: Your auto-reply template should also have these variables if needed:
            // team_name, response_time, contact_email, current_year
            team_name: 'TripPlanner+ Team',
            response_time: '24-48 horas',
            contact_email: 'support@tripplanner.com',
            current_year: new Date().getFullYear()
        }
    };
    
    return sendEmail(emailData);
}

async function sendEmail(emailData) {
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailData)
    });
    
    if (!response.ok) {
        // Try to get more detailed error information
        let errorMessage = `EmailJS API error: ${response.status}`;
        try {
            const errorData = await response.json();
            if (errorData.message) {
                errorMessage = `EmailJS: ${errorData.message}`;
            }
        } catch (e) {
            // If we can't parse JSON, use the status text
            errorMessage = `EmailJS API error: ${response.status} ${response.statusText}`;
        }
        throw new Error(errorMessage);
    }
    
    return response;
}

function showFormStatus(message, type) {
    formStatus.textContent = message;
    formStatus.className = type; // 'success' or 'error'
    
    // Add some CSS for status messages
    if (!formStatus.style.cssText) {
        formStatus.style.cssText = `
            padding: 10px 15px;
            margin-top: 15px;
            border-radius: 5px;
            font-weight: bold;
            text-align: center;
            transition: all 0.3s ease;
        `;
    }
    
    if (type === 'success') {
        formStatus.style.backgroundColor = '#d4edda';
        formStatus.style.color = '#155724';
        formStatus.style.border = '1px solid #c3e6cb';
    } else if (type === 'error') {
        formStatus.style.backgroundColor = '#f8d7da';
        formStatus.style.color = '#721c24';
        formStatus.style.border = '1px solid #f5c6cb';
    }
}