// SkillTrack Login Client Script
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    const submitBtn = document.getElementById('submitBtn');
    const btnSpinner = document.getElementById('btnSpinner');
    const btnText = document.getElementById('btnText');
    const alertBox = document.getElementById('alertBox');
    const alertIconSvg = document.getElementById('alertIconSvg');
    const alertMessage = document.getElementById('alertMessage');

    // Toggle password visibility
    document.querySelectorAll('.password-toggle-btn').forEach(button => {
        button.addEventListener('click', () => {
            const targetId = button.getAttribute('data-target');
            const targetInput = document.getElementById(targetId);
            const eyeIcon = button.querySelector('.eye-icon');
            const eyeOffIcon = button.querySelector('.eye-off-icon');
            if (targetInput.type === 'password') {
                targetInput.type = 'text';
                if (eyeIcon) eyeIcon.style.display = 'none';
                if (eyeOffIcon) eyeOffIcon.style.display = 'block';
            } else {
                targetInput.type = 'password';
                if (eyeIcon) eyeIcon.style.display = 'block';
                if (eyeOffIcon) eyeOffIcon.style.display = 'none';
            }
        });
    });

    // Alert helper
    function showAlert(message, type = 'error') {
        alertBox.style.display = 'flex';
        alertBox.className = `alert-box alert-${type}`;
        if (alertIconSvg) {
            alertIconSvg.innerHTML = type === 'error'
                ? '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>'
                : '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>';
        }
        alertMessage.textContent = message;
        alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function hideAlert() {
        alertBox.style.display = 'none';
        alertBox.className = 'alert-box';
    }

    // Clear individual errors
    function clearErrors() {
        document.querySelectorAll('.field-error').forEach(el => el.textContent = '');
        document.querySelectorAll('input').forEach(el => el.classList.remove('is-invalid'));
    }

    function setFieldError(fieldId, errorId, message) {
        const input = document.getElementById(fieldId);
        const errorEl = document.getElementById(errorId);
        if (input) input.classList.add('is-invalid');
        if (errorEl) errorEl.textContent = message;
    }

    // Clear field error on input
    ['email', 'password'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', () => {
                el.classList.remove('is-invalid');
                const err = document.getElementById(id + 'Error');
                if (err) err.textContent = '';
            });
        }
    });

    // Form submission
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlert();
        clearErrors();

        const email = form.email.value.trim();
        const password = form.password.value;
        const rememberMe = form.rememberMe.checked;

        let hasError = false;

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email) {
            setFieldError('email', 'emailError', 'Email address is required.');
            hasError = true;
        } else if (!emailRegex.test(email)) {
            setFieldError('email', 'emailError', 'Please enter a valid email address.');
            hasError = true;
        }

        if (!password) {
            setFieldError('password', 'passwordError', 'Password is required.');
            hasError = true;
        }

        if (hasError) {
            showAlert('Please provide both your registered email and password.', 'error');
            return;
        }

        // Submitting state
        submitBtn.disabled = true;
        btnSpinner.style.display = 'inline-block';
        btnText.textContent = 'Authenticating...';

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email,
                    password,
                    rememberMe
                })
            });

            const data = await response.json();

            if (!response.ok) {
                showAlert(data.message || 'Invalid email or password.', 'error');
                submitBtn.disabled = false;
                btnSpinner.style.display = 'none';
                btnText.textContent = 'Sign In';
                return;
            }

            // Successful login!
            showAlert(data.message || 'Login successful! Redirecting...', 'success');
            btnText.textContent = 'Redirecting...';

            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 800);

        } catch (err) {
            console.error('Login fetch error:', err);
            showAlert('Unable to connect to the server. Please check your connection.', 'error');
            submitBtn.disabled = false;
            btnSpinner.style.display = 'none';
            btnText.textContent = 'Sign In';
        }
    });
});
