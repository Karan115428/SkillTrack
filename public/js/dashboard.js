// SkillTrack - Student Dashboard Client Script
document.addEventListener('DOMContentLoaded', async () => {
    // Navigation elements
    const navAvatar = document.getElementById('navAvatar');
    const navUserName = document.getElementById('navUserName');
    const logoutBtn = document.getElementById('logoutBtn');

    // Welcome hero elements
    const welcomeAvatar = document.getElementById('welcomeAvatar');
    const welcomeTitle = document.getElementById('welcomeTitle');
    const chipCollege = document.getElementById('chipCollege');
    const chipCourse = document.getElementById('chipCourse');
    const chipYear = document.getElementById('chipYear');
    const chipProfileVal = document.getElementById('chipProfileVal');

    // KPI stats elements
    const statLatestScore = document.getElementById('statLatestScore');
    const statLatestProfile = document.getElementById('statLatestProfile');
    const statTotalTests = document.getElementById('statTotalTests');
    const statStrongSkills = document.getElementById('statStrongSkills');
    const statWeakSkills = document.getElementById('statWeakSkills');

    // Sections
    const profilesContainer = document.getElementById('profilesContainer');
    const strongSkillsList = document.getElementById('strongSkillsList');
    const weakSkillsList = document.getElementById('weakSkillsList');
    const recommendationsContainer = document.getElementById('recommendationsContainer');
    const historyTable = document.getElementById('historyTable');
    const historyTableBody = document.getElementById('historyTableBody');
    const historyEmpty = document.getElementById('historyEmpty');

    let selectedProfileId = null;

    // 1. Fetch authenticated student dashboard summary from MySQL
    try {
        const response = await fetch('/api/dashboard/summary');

        // Check authentication
        if (response.status === 401 || !response.ok) {
            window.location.href = 'login.html';
            return;
        }

        const data = await response.json();
        if (!data.success) {
            console.error('Failed to load dashboard data:', data.message);
            return;
        }

        selectedProfileId = (data.student && data.student.selected_profile_id) || (data.selectedProfile && data.selectedProfile.id) || null;

        // Render sections
        renderStudentInfo(data.student, data.selectedProfile);
        renderStats(data);
        renderJobProfiles(data.profiles, selectedProfileId);
        renderSkills(data.skills);
        renderRecommendations(data.recommendations);
        renderAssessmentHistory(data.assessments);

    } catch (err) {
        console.error('Error connecting to dashboard API:', err);
        window.location.href = 'login.html';
    }

    // ----------------------------------------------------------------
    // Render Functions
    // ----------------------------------------------------------------

    // 1 & 2: Student information & Welcome message
    function renderStudentInfo(student, selectedProfile) {
        if (!student) return;

        const initial = student.full_name ? student.full_name.trim().charAt(0).toUpperCase() : 'S';
        navAvatar.textContent = initial;
        welcomeAvatar.textContent = initial;
        navUserName.textContent = student.full_name;

        welcomeTitle.textContent = 'Welcome back!';
        chipCollege.textContent = student.college_name || 'DBUU';
        chipCourse.textContent = student.course || 'B.Tech CSE';
        chipYear.textContent = student.study_year || '4th Year';

        if (chipProfileVal) {
            if (selectedProfile) {
                chipProfileVal.textContent = selectedProfile.title;
            } else {
                chipProfileVal.textContent = 'None Selected (Choose Below)';
            }
        }
    }

    // 5. KPI Stats & Latest Score
    function renderStats(data) {
        const total = (data.assessments && data.assessments.length) || 0;
        statTotalTests.textContent = total;

        const latest = data.latestAssessment;
        if (latest) {
            const scoreNum = parseFloat(latest.score_percentage);
            statLatestScore.textContent = `${scoreNum}%`;
            
            const dateStr = new Date(latest.completed_at).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric'
            });
            statLatestProfile.textContent = `${latest.profile_name} (${dateStr})`;
        } else {
            statLatestScore.textContent = 'N/A';
            statLatestProfile.textContent = 'No assessments taken yet';
        }

        // Skill counts
        const strongCount = (data.skills && data.skills.strongest && data.skills.strongest.length) || 0;
        const weakCount = (data.skills && data.skills.weakest && data.skills.weakest.length) || 0;
        statStrongSkills.textContent = strongCount;
        statWeakSkills.textContent = weakCount;
    }

    // 3. Available Job Profiles Section (Java, Python, React, Full Stack)
    function renderJobProfiles(profiles, activeSelectedId) {
        if (!profiles || profiles.length === 0) {
            profilesContainer.innerHTML = `
                <div style="grid-column: 1 / -1;" class="empty-box">
                    <div class="empty-icon">📁</div>
                    <p>No job profiles configured yet.</p>
                </div>
            `;
            return;
        }

        profilesContainer.innerHTML = '';

        profiles.forEach(p => {
            const isSelected = p.id === activeSelectedId;
            const card = document.createElement('div');
            card.className = `profile-item-card ${isSelected ? 'selected-card' : ''}`;
            if (isSelected) {
                card.style.border = '2px solid #10b981';
                card.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.25)';
            }

            // Split skills
            const skillsArr = (p.skills || '').split(',').map(s => s.trim()).filter(Boolean);
            const skillsHtml = skillsArr.map(s => `<span class="skill-tag">${escapeHtml(s)}</span>`).join('');

            card.innerHTML = `
                <div>
                    <div class="profile-card-top">
                        <div class="profile-icon-badge">${p.icon || '💻'}</div>
                        <div style="display: flex; gap: 8px; align-items: center;">
                            ${isSelected ? '<span class="status-pill" style="font-size: 0.72rem;">✓ Target Role</span>' : ''}
                            <span class="profile-cat-pill">${escapeHtml(p.category || 'General')}</span>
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
                <div style="display: flex; flex-direction: column; gap: 8px;">
                    <button class="btn-primary" style="width: 100%;" onclick="selectAndRedirectAssessment('${escapeHtml(p.slug)}')">
                        <span>📝</span> Start Assessment
                    </button>
                    ${!isSelected ? `
                        <button class="btn-secondary" style="width: 100%; justify-content: center; font-size: 0.82rem;" onclick="setTargetProfile('${escapeHtml(p.slug)}')">
                            <span>📌</span> Set as Target Profile
                        </button>
                    ` : ''}
                </div>
            `;
            profilesContainer.appendChild(card);
        });
    }

    // 6. Strongest & Weakest Skills
    function renderSkills(skills) {
        const strongest = (skills && skills.strongest) || [];
        const weakest = (skills && skills.weakest) || [];

        // Strongest skills
        if (strongest.length === 0) {
            strongSkillsList.innerHTML = `
                <div class="empty-box" style="padding: 24px;">
                    <div class="empty-icon" style="font-size: 1.8rem;">🌟</div>
                    <div class="empty-title" style="font-size: 0.95rem;">No Strong Skills Recorded</div>
                    <p class="empty-desc" style="font-size: 0.82rem; margin-bottom: 0;">Complete an assessment to reveal your highest-performing technical competencies.</p>
                </div>
            `;
        } else {
            strongSkillsList.innerHTML = strongest.map(s => `
                <div class="skill-progress-item">
                    <div class="skill-progress-label">
                        <span>${escapeHtml(s.topic_name)}</span>
                        <span style="color: #15803d; font-weight: 700;">${s.score_percentage}%</span>
                    </div>
                    <div class="progress-bar-container">
                        <div class="progress-bar-fill progress-fill-strong" style="width: ${Math.min(100, Math.max(10, s.score_percentage))}%;"></div>
                    </div>
                </div>
            `).join('');
        }

        // Weakest skills — hide card if no areas of improvement found
        const weakSkillsCard = document.getElementById('weakSkillsCard');
        if (weakest.length === 0) {
            if (weakSkillsCard) weakSkillsCard.style.display = 'none';
            weakSkillsList.innerHTML = '';
        } else {
            if (weakSkillsCard) weakSkillsCard.style.display = '';
            weakSkillsList.innerHTML = weakest.map(w => `
                <div class="skill-progress-item">
                    <div class="skill-progress-label">
                        <span>${escapeHtml(w.topic_name)}</span>
                        <span style="color: #b45309; font-weight: 700;">${w.score_percentage}%</span>
                    </div>
                    <div class="progress-bar-container">
                        <div class="progress-bar-fill progress-fill-weak" style="width: ${Math.min(100, Math.max(10, w.score_percentage))}%;"></div>
                    </div>
                </div>
            `).join('');
        }
    }

    // 7. Recommended Learning Topics
    function renderRecommendations(recommendations) {
        if (!recommendations || recommendations.length === 0) {
            recommendationsContainer.innerHTML = `
                <div style="grid-column: 1 / -1;" class="empty-box">
                    <div class="empty-icon">💡</div>
                    <h3 class="empty-title">No Recommendations Available Yet</h3>
                    <p class="empty-desc">
                        Our recommendation engine automatically maps weak topics to tailored practice exercises, concepts, and tutorials upon completing an assessment.
                    </p>
                </div>
            `;
            return;
        }

        recommendationsContainer.innerHTML = recommendations.map(r => {
            const points = String(r.recommended_action || '')
                .split(/\n+/)
                .map(p => p.trim())
                .filter(Boolean);
            const listHtml = points.length > 1
                ? `<ul style="margin: 6px 0 0 18px; padding: 0; display: flex; flex-direction: column; gap: 5px;">${points.map(pt => `<li>${escapeHtml(pt)}</li>`).join('')}</ul>`
                : escapeHtml(r.recommended_action);

            return `
                <div class="rec-card">
                    <div class="rec-topic">
                        ${escapeHtml(r.topic_name)}
                    </div>
                    <div class="rec-action">
                        ${listHtml}
                    </div>
                </div>
            `;
        }).join('');
    }

    // 4. Assessment History
    function renderAssessmentHistory(assessments) {
        if (!assessments || assessments.length === 0) {
            historyTable.style.display = 'none';
            historyEmpty.style.display = 'block';
            return;
        }

        historyEmpty.style.display = 'none';
        historyTable.style.display = 'table';
        historyTableBody.innerHTML = '';

        assessments.forEach(item => {
            const tr = document.createElement('tr');

            const score = parseFloat(item.score_percentage);
            let badgeClass = 'mid';
            let statusText = 'Needs Practice';

            if (score >= 75) {
                badgeClass = 'high';
                statusText = 'Passed (Strong)';
            } else if (score < 60) {
                badgeClass = 'low';
                statusText = 'Review Required';
            }

            const dateStr = new Date(item.completed_at).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            tr.innerHTML = `
                <td><strong>${escapeHtml(item.profile_name)}</strong></td>
                <td>${dateStr}</td>
                <td>${item.correct_answers} / ${item.total_questions} correct</td>
                <td><span class="score-badge ${badgeClass}">${score}%</span></td>
                <td><span style="font-weight: 600; font-size: 0.85rem;">${statusText}</span></td>
            `;

            historyTableBody.appendChild(tr);
        });
    }

    // Escape helper
    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // Save profile and redirect to assessment page
    window.selectAndRedirectAssessment = async function(slug) {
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
                alert(data.message || 'Error selecting profile.');
            }
        } catch (err) {
            console.error('Profile selection error:', err);
            alert('Unable to connect to server.');
        }
    };

    // Save profile as target without immediate redirect
    window.setTargetProfile = async function(slug) {
        try {
            const res = await fetch('/api/dashboard/select-profile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ profileSlug: slug })
            });

            const data = await res.json();
            if (data.success) {
                alert(`Target profile updated to "${data.profile.title}"!`);
                window.location.reload();
            } else {
                alert(data.message || 'Error updating profile.');
            }
        } catch (err) {
            console.error('Profile update error:', err);
            alert('Unable to connect to server.');
        }
    };

    // 8. Logout functionality
    logoutBtn.addEventListener('click', async () => {
        try {
            logoutBtn.disabled = true;
            logoutBtn.innerHTML = '<span>⏳</span> Logging out...';
            const res = await fetch('/api/logout', { method: 'POST' });
            if (res.ok) {
                window.location.href = 'login.html';
            } else {
                alert('Logout failed. Please try again.');
                logoutBtn.disabled = false;
                logoutBtn.innerHTML = '<span>🚪</span> Logout';
            }
        } catch (err) {
            console.error('Logout error:', err);
            window.location.href = 'login.html';
        }
    });
});
