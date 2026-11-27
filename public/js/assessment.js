// SkillTrack - Assessment Client Script
document.addEventListener('DOMContentLoaded', async () => {
    const navAvatar = document.getElementById('navAvatar');
    const navUserName = document.getElementById('navUserName');
    const logoutBtn = document.getElementById('logoutBtn');

    const profileIconDisplay = document.getElementById('profileIconDisplay');
    const profileCatBadge = document.getElementById('profileCatBadge');
    const assessmentProfileTitle = document.getElementById('assessmentProfileTitle');
    const assessmentProfileDesc = document.getElementById('assessmentProfileDesc');
    const assessmentSkillsList = document.getElementById('assessmentSkillsList');
    const dispTotalQuestions = document.getElementById('dispTotalQuestions');

    const btnTakeAssessment = document.getElementById('btnTakeAssessment');
    const assessSpinner = document.getElementById('assessSpinner');
    const assessBtnText = document.getElementById('assessBtnText');
    const assessmentResultCard = document.getElementById('assessmentResultCard');

    // Parse URL params
    const urlParams = new URLSearchParams(window.location.search);
    let targetSlug = urlParams.get('profile');

    let currentProfile = null;

    try {
        const response = await fetch('/api/dashboard/summary');
        if (response.status === 401 || !response.ok) {
            window.location.href = 'login.html';
            return;
        }

        const data = await response.json();
        if (!data.success) {
            console.error('Error fetching dashboard summary:', data.message);
            return;
        }

        // Student Info
        if (data.student) {
            const initial = data.student.full_name ? data.student.full_name.trim().charAt(0).toUpperCase() : 'S';
            navAvatar.textContent = initial;
            navUserName.textContent = data.student.full_name;
        }

        // Determine which profile to display
        const profiles = data.profiles || [];
        if (targetSlug) {
            currentProfile = profiles.find(p => p.slug === targetSlug);
        }

        if (!currentProfile && data.selectedProfile) {
            currentProfile = data.selectedProfile;
        }

        if (!currentProfile && profiles.length > 0) {
            // Default to first profile or prompt user
            currentProfile = profiles[0];
        }

        if (!currentProfile) {
            window.location.href = 'profiles.html';
            return;
        }

        // Render profile assessment details
        renderProfileAssessment(currentProfile);

    } catch (err) {
        console.error('Error loading assessment page:', err);
        window.location.href = 'login.html';
    }

    function renderProfileAssessment(profile) {
        profileIconDisplay.textContent = profile.icon || '💻';
        profileCatBadge.textContent = profile.category || 'Technical Assessment';
        assessmentProfileTitle.textContent = `${profile.title} Assessment`;
        assessmentProfileDesc.textContent = profile.description;
        dispTotalQuestions.textContent = `${profile.question_count || 15} Questions`;

        const skillsArr = (profile.skills || '').split(',').map(s => s.trim()).filter(Boolean);
        assessmentSkillsList.innerHTML = skillsArr.map(s => `<span class="skill-tag" style="padding: 6px 12px; font-size: 0.84rem;">🎯 ${escapeHtml(s)}</span>`).join('');
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // Begin Assessment Action
    btnTakeAssessment.addEventListener('click', async () => {
        if (!currentProfile) return;

        btnTakeAssessment.disabled = true;
        assessSpinner.style.display = 'inline-block';
        assessBtnText.textContent = 'Evaluating questions & computing topic scores...';

        try {
            // Also ensure selected profile is saved
            await fetch('/api/dashboard/select-profile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ profileSlug: currentProfile.slug })
            });

            // Simulate / record assessment
            const res = await fetch('/api/dashboard/demo-assessment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ profileSlug: currentProfile.slug })
            });

            const result = await res.json();

            if (result.success) {
                assessSpinner.style.display = 'none';
                assessBtnText.textContent = '✅ Assessment Submitted';
                assessmentResultCard.style.display = 'block';
                assessmentResultCard.scrollIntoView({ behavior: 'smooth' });
            } else {
                alert('Assessment evaluation failed: ' + result.message);
                btnTakeAssessment.disabled = false;
                assessSpinner.style.display = 'none';
                assessBtnText.textContent = '🚀 Begin Technical Assessment';
            }
        } catch (err) {
            console.error('Assessment execution error:', err);
            alert('Failed to connect to assessment server.');
            btnTakeAssessment.disabled = false;
            assessSpinner.style.display = 'none';
            assessBtnText.textContent = '🚀 Begin Technical Assessment';
        }
    });

    // Logout
    logoutBtn.addEventListener('click', async () => {
        try {
            await fetch('/api/logout', { method: 'POST' });
            window.location.href = 'login.html';
        } catch (err) {
            window.location.href = 'login.html';
        }
    });
});
