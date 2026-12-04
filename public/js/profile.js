document.addEventListener('DOMContentLoaded', async () => {
    const navAvatar = document.getElementById('navAvatar');
    const navUserName = document.getElementById('navUserName');
    const profileAvatar = document.getElementById('profileAvatar');
    const logoutBtn = document.getElementById('logoutBtn');

    const form = document.getElementById('profileForm');
    const fullNameInput = document.getElementById('fullName');
    const emailInput = document.getElementById('email');
    const collegeNameInput = document.getElementById('collegeName');
    const courseSelect = document.getElementById('course');
    const studyYearSelect = document.getElementById('studyYear');
    const profileSlugSelect = document.getElementById('profileSlug');

    const saveBtn = document.getElementById('saveProfileBtn');
    const saveSpinner = document.getElementById('saveSpinner');
    const saveBtnText = document.getElementById('saveBtnText');
    const alertBox = document.getElementById('profileAlert');
    const alertMsg = document.getElementById('profileAlertMessage');

    function showAlert(message, type = 'error') {
        alertBox.style.display = 'flex';
        alertBox.className = `alert-box alert-${type}`;
        alertMsg.textContent = message;
    }

    try {
        const res = await fetch('/api/dashboard/summary');
        if (res.status === 401 || !res.ok) {
            window.location.href = 'login.html';
            return;
        }

        const data = await res.json();
        if (!data.success || !data.student) {
            showAlert('Unable to load student profile.');
            return;
        }

        const student = data.student;
        const initial = student.full_name ? student.full_name.trim().charAt(0).toUpperCase() : 'S';
        navAvatar.textContent = initial;
        profileAvatar.textContent = initial;
        navUserName.textContent = student.full_name;

        fullNameInput.value = student.full_name || '';
        emailInput.value = student.email || '';
        collegeNameInput.value = student.college_name || '';
        if (student.course) courseSelect.value = student.course;
        if (student.study_year) studyYearSelect.value = student.study_year;

        if (Array.isArray(data.profiles)) {
            data.profiles.forEach(p => {
                const opt = document.createElement('option');
                opt.value = p.slug;
                opt.textContent = p.title;
                if (data.selectedProfile && data.selectedProfile.slug === p.slug) {
                    opt.selected = true;
                }
                profileSlugSelect.appendChild(opt);
            });
        }
    } catch (err) {
        console.error('Profile load error:', err);
        showAlert('Failed to connect to server.');
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        alertBox.style.display = 'none';

        const fullName = fullNameInput.value.trim();
        const collegeName = collegeNameInput.value.trim();
        const course = courseSelect.value;
        const studyYear = studyYearSelect.value;
        const profileSlug = profileSlugSelect.value;

        if (!fullName || !collegeName || !course || !studyYear) {
            showAlert('Please fill in all required fields.');
            return;
        }

        saveBtn.disabled = true;
        saveSpinner.style.display = 'inline-block';
        saveBtnText.textContent = 'Saving...';

        try {
            const res = await fetch('/api/dashboard/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullName, collegeName, course, studyYear, profileSlug })
            });
            const rawText = await res.text();
            let data = {};
            try {
                data = JSON.parse(rawText);
            } catch (_) {
                data = { success: false, message: `Server error (${res.status}): ${rawText.slice(0, 100)}` };
            }

            if (!res.ok || !data.success) {
                showAlert(data.message || 'Failed to update profile.');
            } else {
                const initial = fullName.charAt(0).toUpperCase();
                navAvatar.textContent = initial;
                profileAvatar.textContent = initial;
                navUserName.textContent = fullName;
                showAlert('Profile details saved successfully.', 'success');
            }
        } catch (err) {
            console.error('Profile save error:', err);
            showAlert(`Unable to connect to server (${err.message || 'network error'}).`);
        } finally {
            saveBtn.disabled = false;
            saveSpinner.style.display = 'none';
            saveBtnText.textContent = 'Save Changes';
        }
    });

    logoutBtn.addEventListener('click', async () => {
        try {
            await fetch('/api/logout', { method: 'POST' });
        } finally {
            window.location.href = 'login.html';
        }
    });
});
