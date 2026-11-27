// SkillTrack - Job Profile Selection Client Script
document.addEventListener('DOMContentLoaded', async () => {
    const navAvatar = document.getElementById('navAvatar');
    const navUserName = document.getElementById('navUserName');
    const logoutBtn = document.getElementById('logoutBtn');
    const profilesList = document.getElementById('profilesList');
    const selectedProfileChipContainer = document.getElementById('selectedProfileChipContainer');
    const currentProfileName = document.getElementById('currentProfileName');

    let currentSelectedId = null;

    try {
        // Fetch student summary and available profiles
        const response = await fetch('/api/dashboard/summary');
        if (response.status === 401 || !response.ok) {
            window.location.href = 'login.html';
            return;
        }

        const data = await response.json();
        if (!data.success) {
            console.error('Error fetching profiles:', data.message);
            return;
        }

        // Student Nav Info
        if (data.student) {
            const initial = data.student.full_name ? data.student.full_name.trim().charAt(0).toUpperCase() : 'S';
            navAvatar.textContent = initial;
            navUserName.textContent = data.student.full_name;
            currentSelectedId = data.student.selected_profile_id;
        }

        if (data.selectedProfile) {
            selectedProfileChipContainer.style.display = 'block';
            currentProfileName.textContent = data.selectedProfile.title;
        }

        renderProfiles(data.profiles, currentSelectedId);

    } catch (err) {
        console.error('Error loading profiles page:', err);
        window.location.href = 'login.html';
    }

    function renderProfiles(profiles, selectedId) {
        if (!profiles || profiles.length === 0) {
            profilesList.innerHTML = `
                <div style="grid-column: 1 / -1;" class="empty-box">
                    <div class="empty-icon">📁</div>
                    <p>No profiles found in database.</p>
                </div>
            `;
            return;
        }

        profilesList.innerHTML = '';

        profiles.forEach(p => {
            const isSelected = p.id === selectedId;
            const card = document.createElement('div');
            card.className = `profile-item-card ${isSelected ? 'selected-card' : ''}`;
            if (isSelected) {
                card.style.border = '2px solid #10b981';
                card.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.25)';
            }

            const skillsArr = (p.skills || '').split(',').map(s => s.trim()).filter(Boolean);
            const skillsHtml = skillsArr.map(s => `<span class="skill-tag">${escapeHtml(s)}</span>`).join('');

            card.innerHTML = `
                <div>
                    <div class="profile-card-top">
                        <div class="profile-icon-badge">${p.icon || '💻'}</div>
                        <div style="display: flex; gap: 8px; align-items: center;">
                            ${isSelected ? '<span class="status-pill" style="font-size: 0.72rem;">✓ Active Choice</span>' : ''}
                            <span class="profile-cat-pill">${escapeHtml(p.category || 'Engineering')}</span>
                        </div>
                    </div>
                    <h3 class="profile-card-title">${escapeHtml(p.title)}</h3>
                    <p class="profile-card-desc">${escapeHtml(p.description)}</p>
                    <div style="margin-bottom: 8px;">
                        <span style="font-size: 0.78rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em;">Required Technical Skills:</span>
                    </div>
                    <div class="profile-skills-list">
                        ${skillsHtml}
                    </div>
                </div>
                <div style="display: flex; flex-direction: column; gap: 10px;">
                    <button class="btn-primary" style="width: 100%;" onclick="selectAndStartProfile('${escapeHtml(p.slug)}')">
                        <span>📝</span> Start Assessment
                    </button>
                    ${!isSelected ? `
                        <button class="btn-secondary" style="width: 100%; justify-content: center;" onclick="selectProfileOnly('${escapeHtml(p.slug)}')">
                            <span>📌</span> Set as Target Profile
                        </button>
                    ` : `
                        <div style="text-align: center; font-size: 0.82rem; color: #166534; font-weight: 600; padding: 4px;">
                            Currently selected for your profile
                        </div>
                    `}
                </div>
            `;
            profilesList.appendChild(card);
        });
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

    // Select profile and redirect directly to assessment
    window.selectAndStartProfile = async function(slug) {
        try {
            const res = await fetch('/api/dashboard/select-profile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ profileSlug: slug })
            });

            const data = await res.json();
            if (data.success && data.redirectUrl) {
                window.location.href = data.redirectUrl;
            } else {
                alert(data.message || 'Error saving profile.');
            }
        } catch (err) {
            console.error('Error selecting profile:', err);
            alert('Unable to connect to server.');
        }
    };

    // Save profile choice without immediate redirect
    window.selectProfileOnly = async function(slug) {
        try {
            const res = await fetch('/api/dashboard/select-profile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ profileSlug: slug })
            });

            const data = await res.json();
            if (data.success) {
                alert(`Target profile set to "${data.profile.title}"!`);
                window.location.reload();
            } else {
                alert(data.message || 'Error saving profile.');
            }
        } catch (err) {
            console.error('Error saving profile:', err);
            alert('Unable to connect to server.');
        }
    };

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
