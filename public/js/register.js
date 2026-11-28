// SkillTrack Registration Client Script
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('registrationForm');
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
        document.querySelectorAll('input, select').forEach(el => el.classList.remove('is-invalid'));
    }

    function setFieldError(fieldId, errorId, message) {
        const input = document.getElementById(fieldId);
        const errorEl = document.getElementById(errorId);
        if (input) input.classList.add('is-invalid');
        if (errorEl) errorEl.textContent = message;
    }

    // Input change listeners to clear individual error
    ['fullName', 'email', 'password', 'confirmPassword', 'collegeName', 'course', 'studyYear'].forEach(id => {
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

        const fullName = form.fullName.value.trim();
        const email = form.email.value.trim();
        const password = form.password.value;
        const confirmPassword = form.confirmPassword.value;
        const collegeName = form.collegeName.value.trim();
        const course = form.course.value;
        const studyYear = form.studyYear.value;

        // Validation
        let hasError = false;

        if (!fullName) {
            setFieldError('fullName', 'fullNameError', 'Full Name is required.');
            hasError = true;
        }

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
        } else if (password.length < 6) {
            setFieldError('password', 'passwordError', 'Password must be at least 6 characters.');
            hasError = true;
        }

        if (!confirmPassword) {
            setFieldError('confirmPassword', 'confirmPasswordError', 'Please confirm your password.');
            hasError = true;
        } else if (password !== confirmPassword) {
            setFieldError('confirmPassword', 'confirmPasswordError', 'Passwords do not match.');
            hasError = true;
        }

        if (!collegeName) {
            setFieldError('collegeName', 'collegeNameError', 'College name is required.');
            hasError = true;
        }

        if (!course) {
            setFieldError('course', 'courseError', 'Please select your course.');
            hasError = true;
        }

        if (!studyYear) {
            setFieldError('studyYear', 'studyYearError', 'Please select your year of study.');
            hasError = true;
        }

        if (hasError) {
            showAlert('Please fix the errors highlighted above.', 'error');
            return;
        }

        // Submitting state
        submitBtn.disabled = true;
        btnSpinner.style.display = 'inline-block';
        btnText.textContent = 'Registering student...';

        try {
            const response = await fetch('/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    fullName,
                    email,
                    password,
                    confirmPassword,
                    collegeName,
                    course,
                    studyYear
                })
            });

            const data = await response.json();

            if (!response.ok) {
                // If backend provided field-specific error
                if (data.field) {
                    setFieldError(data.field, `${data.field}Error`, data.message);
                }
                showAlert(data.message || 'Registration failed. Please try again.', 'error');
                submitBtn.disabled = false;
                btnSpinner.style.display = 'none';
                btnText.textContent = 'Create Account';
                return;
            }

            // Success!
            showAlert(data.message || 'Registration successful! Redirecting to login...', 'success');
            form.reset();
            btnText.textContent = 'Redirecting...';

            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1500);

        } catch (err) {
            console.error('Registration fetch error:', err);
            showAlert('Unable to connect to the server. Please check your network/server.', 'error');
            submitBtn.disabled = false;
            btnSpinner.style.display = 'none';
            btnText.textContent = 'Create Account';
        }
    });
});
