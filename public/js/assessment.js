// SkillTrack - Interactive Technical Assessment & Evaluation Runner
document.addEventListener('DOMContentLoaded', async () => {
    // Navigation elements
    const navAvatar = document.getElementById('navAvatar');
    const navUserName = document.getElementById('navUserName');
    const logoutBtn = document.getElementById('logoutBtn');

    // Header banner elements
    const assessmentHero = document.getElementById('assessmentHero');
    const profileIconDisplay = document.getElementById('profileIconDisplay');
    const profileCatBadge = document.getElementById('profileCatBadge');
    const assessmentProfileTitle = document.getElementById('assessmentProfileTitle');
    const assessmentProfileDesc = document.getElementById('assessmentProfileDesc');
    const assessmentSkillsList = document.getElementById('assessmentSkillsList');
    const btnChangeProfile = document.getElementById('btnChangeProfile');

    // State 1: Pre-Assessment elements
    const preAssessmentCard = document.getElementById('preAssessmentCard');
    const btnStartExam = document.getElementById('btnStartExam');
    const startSpinner = document.getElementById('startSpinner');
    const startBtnText = document.getElementById('startBtnText');

    // State 2: Active Test Runner elements
    const testRunnerSection = document.getElementById('testRunnerSection');
    const currentTopicBadge = document.getElementById('currentTopicBadge');
    const currentQNum = document.getElementById('currentQNum');
    const totalQNum = document.getElementById('totalQNum');
    const timerCountdown = document.getElementById('timerCountdown');
    const timerBadge = document.getElementById('timerBadge');
    const testProgressFill = document.getElementById('testProgressFill');
    const questionText = document.getElementById('questionText');
    const questionCodeBlock = document.getElementById('questionCodeBlock');
    const questionCodeContent = document.getElementById('questionCodeContent');
    const optionsList = document.getElementById('optionsList');
    const btnPrevQ = document.getElementById('btnPrevQ');
    const btnNextQ = document.getElementById('btnNextQ');
    const btnClearChoice = document.getElementById('btnClearChoice');
    const btnSubmitExam = document.getElementById('btnSubmitExam');
    const submitSpinner = document.getElementById('submitSpinner');
    const submitBtnText = document.getElementById('submitBtnText');
    const btnSidebarSubmit = document.getElementById('btnSidebarSubmit');
    const paletteGrid = document.getElementById('paletteGrid');
    const answeredCountBadge = document.getElementById('answeredCountBadge');

    // State 3: Results elements
    const resultsSection = document.getElementById('resultsSection');
    const resultScoreCircle = document.getElementById('resultScoreCircle');
    const resultScorePct = document.getElementById('resultScorePct');
    const resultReadinessBadge = document.getElementById('resultReadinessBadge');
    const resultProfileTitle = document.getElementById('resultProfileTitle');
    const resultSummaryText = document.getElementById('resultSummaryText');
    const resultStreamUpdateNotice = document.getElementById('resultStreamUpdateNotice');
    const topicResultsGrid = document.getElementById('topicResultsGrid');
    const resultRecsGrid = document.getElementById('resultRecsGrid');
    const reviewQuestionsList = document.getElementById('reviewQuestionsList');
    const btnRetakeExam = document.getElementById('btnRetakeExam');

    // Test runtime state
    let currentProfile = null;
    let questionsData = [];
    let currentQuestionIndex = 0;
    let userAnswers = {}; // { questionId: optionIndex }
    let timerInterval = null;
    let remainingSeconds = 15 * 60; // 15 mins

    // 1. Fetch student & profile info
    const urlParams = new URLSearchParams(window.location.search);
    const targetSlug = urlParams.get('profile');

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

        // Determine current profile
        const profiles = data.profiles || [];
        if (targetSlug) {
            currentProfile = profiles.find(p => p.slug === targetSlug);
        }
        if (!currentProfile && data.selectedProfile) {
            currentProfile = data.selectedProfile;
        }
        if (!currentProfile && profiles.length > 0) {
            currentProfile = profiles[0];
        }

        if (!currentProfile) {
            window.location.href = 'profiles.html';
            return;
        }

        renderPreAssessment(currentProfile);

    } catch (err) {
        console.error('Error loading assessment page:', err);
        window.location.href = 'login.html';
    }

    // ----------------------------------------------------------------
    // Pre-Assessment Render
    // ----------------------------------------------------------------
    function renderPreAssessment(profile) {
        profileIconDisplay.textContent = profile.icon || '💻';
        profileCatBadge.textContent = profile.category || 'Technical Assessment';
        assessmentProfileTitle.textContent = `${profile.title} Assessment`;
        assessmentProfileDesc.textContent = profile.description;

        const skillsArr = (profile.skills || '').split(',').map(s => s.trim()).filter(Boolean);
        assessmentSkillsList.innerHTML = skillsArr.map(s => `
            <span class="skill-tag" style="padding: 6px 12px; font-size: 0.84rem;">
                🎯 ${escapeHtml(s)}
            </span>
        `).join('');
    }

    // ----------------------------------------------------------------
    // Start Assessment
    // ----------------------------------------------------------------
    btnStartExam.addEventListener('click', async () => {
        if (!currentProfile) return;

        btnStartExam.disabled = true;
        startSpinner.style.display = 'inline-block';
        startBtnText.textContent = 'Loading questions...';

        try {
            // Save selected profile in DB
            await fetch('/api/dashboard/select-profile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ profileSlug: currentProfile.slug })
            });

            // Fetch 10 questions for this profile & selected difficulty
            const difficultySelect = document.getElementById('difficultySelect');
            const difficulty = difficultySelect ? difficultySelect.value : 'Intermediate';
            const qRes = await fetch(`/api/dashboard/assessment-questions?profile=${encodeURIComponent(currentProfile.slug)}&difficulty=${encodeURIComponent(difficulty)}`);
            const qData = await qRes.json();

            if (!qData.success || !qData.data || !qData.data.questions) {
                alert('Failed to load questions: ' + (qData.message || 'Unknown error'));
                btnStartExam.disabled = false;
                startSpinner.style.display = 'none';
                startBtnText.textContent = '🚀 Start 10-Question Assessment';
                return;
            }

            questionsData = qData.data.questions;
            totalQNum.textContent = questionsData.length;
            remainingSeconds = (qData.data.timeLimitMinutes || 15) * 60;

            // Switch to test runner UI
            preAssessmentCard.style.display = 'none';
            testRunnerSection.style.display = 'block';
            window.scrollTo({ top: 0, behavior: 'smooth' });

            // Initialize question palette & first question
            initPalette();
            currentQuestionIndex = 0;
            renderQuestion(currentQuestionIndex);
            startTimer();

        } catch (err) {
            console.error('Error starting assessment:', err);
            alert('Failed to connect to assessment service.');
            btnStartExam.disabled = false;
            startSpinner.style.display = 'none';
            startBtnText.textContent = '🚀 Start 10-Question Assessment';
        }
    });

    // ----------------------------------------------------------------
    // Question Palette Initialization
    // ----------------------------------------------------------------
    function initPalette() {
        paletteGrid.innerHTML = '';
        questionsData.forEach((q, idx) => {
            const btn = document.createElement('button');
            btn.className = `palette-btn ${idx === 0 ? 'current' : ''}`;
            btn.id = `palette-btn-${idx}`;
            btn.textContent = idx + 1;
            btn.title = `Jump to question ${idx + 1}: ${q.topic}`;
            btn.addEventListener('click', () => {
                goToQuestion(idx);
            });
            paletteGrid.appendChild(btn);
        });
        updateAnsweredCount();
    }

    function updatePaletteStatus() {
        questionsData.forEach((q, idx) => {
            const btn = document.getElementById(`palette-btn-${idx}`);
            if (!btn) return;

            btn.className = 'palette-btn';
            if (userAnswers[q.id] !== undefined) {
                btn.classList.add('answered');
            }
            if (idx === currentQuestionIndex) {
                btn.classList.add('current');
            }
        });
        updateAnsweredCount();
    }

    function updateAnsweredCount() {
        const count = Object.keys(userAnswers).length;
        answeredCountBadge.textContent = `${count} / ${questionsData.length} Answered`;
    }

    // ----------------------------------------------------------------
    // Render Active Question
    // ----------------------------------------------------------------
    function renderQuestion(index) {
        if (index < 0 || index >= questionsData.length) return;
        currentQuestionIndex = index;
        const q = questionsData[index];

        currentQNum.textContent = index + 1;
        currentTopicBadge.textContent = q.topic || 'General';
        questionText.textContent = q.question;

        // Code snippet
        if (q.codeSnippet) {
            questionCodeContent.textContent = q.codeSnippet;
            questionCodeBlock.style.display = 'block';
        } else {
            questionCodeBlock.style.display = 'none';
        }

        // Progress bar percentage
        const progressPct = ((index + 1) / questionsData.length) * 100;
        testProgressFill.style.width = `${progressPct}%`;

        // Render options A, B, C, D
        const optionMarkers = ['A', 'B', 'C', 'D'];
        optionsList.innerHTML = '';

        q.options.forEach((optText, optIdx) => {
            const isSelected = userAnswers[q.id] === optIdx;
            const optDiv = document.createElement('div');
            optDiv.className = `option-item ${isSelected ? 'selected' : ''}`;
            optDiv.innerHTML = `
                <div class="option-marker">${optionMarkers[optIdx]}</div>
                <div class="option-label-text">${escapeHtml(optText)}</div>
            `;
            optDiv.addEventListener('click', () => {
                selectOption(q.id, optIdx);
            });
            optionsList.appendChild(optDiv);
        });

        // Navigation button visibility
        btnPrevQ.disabled = index === 0;
        if (index === questionsData.length - 1) {
            btnNextQ.style.display = 'none';
            btnSubmitExam.style.display = 'inline-flex';
        } else {
            btnNextQ.style.display = 'inline-flex';
            btnSubmitExam.style.display = 'none';
        }

        updatePaletteStatus();
    }

    function selectOption(questionId, optionIndex) {
        userAnswers[questionId] = optionIndex;
        renderQuestion(currentQuestionIndex);
    }

    function clearCurrentOption() {
        const q = questionsData[currentQuestionIndex];
        if (q && userAnswers[q.id] !== undefined) {
            delete userAnswers[q.id];
            renderQuestion(currentQuestionIndex);
        }
    }

    function goToQuestion(index) {
        if (index >= 0 && index < questionsData.length) {
            renderQuestion(index);
        }
    }

    // Navigation event listeners
    btnPrevQ.addEventListener('click', () => {
        if (currentQuestionIndex > 0) {
            goToQuestion(currentQuestionIndex - 1);
        }
    });

    btnNextQ.addEventListener('click', () => {
        if (currentQuestionIndex < questionsData.length - 1) {
            goToQuestion(currentQuestionIndex + 1);
        }
    });

    btnClearChoice.addEventListener('click', () => {
        clearCurrentOption();
    });

    // ----------------------------------------------------------------
    // Timer Countdown
    // ----------------------------------------------------------------
    function startTimer() {
        if (timerInterval) clearInterval(timerInterval);

        function tick() {
            if (remainingSeconds <= 0) {
                clearInterval(timerInterval);
                alert('Time has expired! Submitting your answers automatically.');
                submitAssessment();
                return;
            }

            remainingSeconds--;
            const mins = Math.floor(remainingSeconds / 60);
            const secs = remainingSeconds % 60;
            timerCountdown.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

            if (remainingSeconds <= 120) {
                timerBadge.classList.add('warning');
            }
        }

        tick();
        timerInterval = setInterval(tick, 1000);
    }

    // ----------------------------------------------------------------
    // Assessment Submission
    // ----------------------------------------------------------------
    btnSubmitExam.addEventListener('click', () => confirmAndSubmit());
    btnSidebarSubmit.addEventListener('click', () => confirmAndSubmit());

    function confirmAndSubmit() {
        const answeredCount = Object.keys(userAnswers).length;
        const total = questionsData.length;

        if (answeredCount < total) {
            const unanswered = total - answeredCount;
            const confirmProceed = confirm(
                `You have answered ${answeredCount} of ${total} questions (${unanswered} unanswered).\n\nAre you sure you want to finalize and submit your assessment?`
            );
            if (!confirmProceed) return;
        } else {
            const confirmProceed = confirm('Are you sure you want to submit your assessment for scoring?');
            if (!confirmProceed) return;
        }

        submitAssessment();
    }

    async function submitAssessment() {
        if (timerInterval) clearInterval(timerInterval);

        btnSubmitExam.disabled = true;
        btnSidebarSubmit.disabled = true;
        submitSpinner.style.display = 'inline-block';
        submitBtnText.textContent = 'Evaluating answers...';

        try {
            const res = await fetch('/api/dashboard/submit-assessment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    profileSlug: currentProfile.slug,
                    answers: userAnswers
                })
            });

            const data = await res.json();

            if (!data.success || !data.result) {
                alert('Assessment evaluation failed: ' + (data.message || 'Unknown error'));
                btnSubmitExam.disabled = false;
                btnSidebarSubmit.disabled = false;
                submitSpinner.style.display = 'none';
                submitBtnText.textContent = 'Submit Assessment ✓';
                return;
            }

            // Display comprehensive results
            displayResults(data.result);

        } catch (err) {
            console.error('Error submitting assessment:', err);
            alert('Failed to connect to assessment server.');
            btnSubmitExam.disabled = false;
            btnSidebarSubmit.disabled = false;
            submitSpinner.style.display = 'none';
            submitBtnText.textContent = 'Submit Assessment ✓';
        }
    }

    // ----------------------------------------------------------------
    // Results View Render
    // ----------------------------------------------------------------
    function displayResults(result) {
        testRunnerSection.style.display = 'none';
        resultsSection.style.display = 'block';
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // Score gauge and readiness badge
        const score = result.scorePercentage;
        resultScorePct.textContent = `${score}%`;

        resultScoreCircle.className = 'score-circle';
        if (score >= 75) {
            resultScoreCircle.classList.add('high');
            resultReadinessBadge.className = 'readiness-pill readiness-ready';
        } else if (score >= 50) {
            resultScoreCircle.classList.add('mid');
            resultReadinessBadge.className = 'readiness-pill readiness-developing';
        } else {
            resultScoreCircle.classList.add('low');
            resultReadinessBadge.className = 'readiness-pill readiness-untested';
        }

        resultReadinessBadge.textContent = result.readinessStatus || 'Assessed';
        resultProfileTitle.textContent = `${result.profileTitle} Assessment Complete!`;
        resultSummaryText.textContent = `You correctly answered ${result.correctAnswers} out of ${result.totalQuestions} questions (${score}%).`;
        resultStreamUpdateNotice.textContent = `Profile & Stream Updated: Your readiness status and test score for the "${result.profileTitle}" stream have been recorded.`;

        // Topic-Wise Breakdown
        topicResultsGrid.innerHTML = '';
        (result.topicBreakdown || []).forEach(tb => {
            const card = document.createElement('div');
            const statusClass = tb.status === 'Strong' ? 'strong' : (tb.status === 'Moderate' ? 'moderate' : 'needs-improvement');
            card.className = `topic-result-card ${statusClass}`;

            const badgeColor = tb.status === 'Strong' ? '#15803d; background: #dcfce7;' : (tb.status === 'Moderate' ? '#b45309; background: #fef3c7;' : '#b91c1c; background: #fee2e2;');

            card.innerHTML = `
                <div class="topic-card-header">
                    <div>
                        <div class="topic-card-title">${escapeHtml(tb.topic)}</div>
                        <span style="font-size: 0.75rem; font-weight: 700; padding: 2px 8px; border-radius: 9999px; color: ${badgeColor}">
                            ${tb.status}
                        </span>
                    </div>
                    <div style="text-align: right;">
                        <div class="topic-card-pct">${tb.scorePercentage}%</div>
                        <div style="font-size: 0.75rem; color: #64748b;">${tb.correct} / ${tb.total} Correct</div>
                    </div>
                </div>
                <div class="progress-bar-container" style="margin-top: 10px;">
                    <div class="progress-bar-fill ${tb.status === 'Strong' ? 'progress-fill-strong' : 'progress-fill-weak'}" style="width: ${tb.scorePercentage}%;"></div>
                </div>
            `;
            topicResultsGrid.appendChild(card);
        });

        // Recommendations
        resultRecsGrid.innerHTML = '';
        (result.recommendations || []).forEach(rec => {
            const recCard = document.createElement('div');
            recCard.className = 'rec-card';
            recCard.innerHTML = `
                <div class="rec-topic">
                    <span>💡</span> ${escapeHtml(rec.topic)}
                </div>
                <div class="rec-action">${escapeHtml(rec.action)}</div>
            `;
            resultRecsGrid.appendChild(recCard);
        });

        // Question Review Accordion
        reviewQuestionsList.innerHTML = '';
        const optionMarkers = ['A', 'B', 'C', 'D'];
        (result.questionReview || []).forEach((q, idx) => {
            const revDiv = document.createElement('div');
            revDiv.className = 'review-item';

            const userChoiceLabel = q.userChoice !== null && q.userChoice !== undefined ? `${optionMarkers[q.userChoice]}: ${escapeHtml(q.options[q.userChoice])}` : 'None (Skipped)';
            const correctChoiceLabel = `${optionMarkers[q.correctChoice]}: ${escapeHtml(q.options[q.correctChoice])}`;

            revDiv.innerHTML = `
                <div class="review-item-header" onclick="this.nextElementSibling.style.display = this.nextElementSibling.style.display === 'none' ? 'block' : 'none'">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span style="font-size: 1.1rem;">${q.isCorrect ? '✅' : '❌'}</span>
                        <span style="font-weight: 700; font-size: 0.95rem; color: #0f172a;">
                            Q${q.number}: ${escapeHtml(q.topic)}
                        </span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <span style="font-size: 0.8rem; font-weight: 600; color: ${q.isCorrect ? '#16a34a' : '#dc2626'}">
                            ${q.isCorrect ? 'Correct (+1)' : 'Incorrect (0)'}
                        </span>
                        <span style="font-size: 0.8rem; color: #64748b;">▼</span>
                    </div>
                </div>
                <div class="review-body" style="${idx === 0 ? 'display: block;' : 'display: none;'}">
                    <p style="font-size: 0.95rem; font-weight: 600; color: #1e293b; margin-bottom: 12px;">
                        ${escapeHtml(q.question)}
                    </p>
                    ${q.codeSnippet ? `<pre class="question-code-block"><code>${escapeHtml(q.codeSnippet)}</code></pre>` : ''}

                    <div style="display: grid; gap: 8px; margin-top: 12px;">
                        <div style="font-size: 0.88rem; padding: 8px 12px; border-radius: 6px; background: ${q.isCorrect ? '#f0fdf4; border: 1px solid #bbf7d0;' : '#fef2f2; border: 1px solid #fecaca;'}">
                            <strong>Your Answer:</strong> ${userChoiceLabel}
                        </div>
                        ${!q.isCorrect ? `
                        <div style="font-size: 0.88rem; padding: 8px 12px; border-radius: 6px; background: #f0fdf4; border: 1px solid #bbf7d0;">
                            <strong>Correct Answer:</strong> ${correctChoiceLabel}
                        </div>
                        ` : ''}
                    </div>

                    <div class="review-explanation">
                        <strong>Technical Rationale:</strong> ${escapeHtml(q.explanation)}
                    </div>
                </div>
            `;
            reviewQuestionsList.appendChild(revDiv);
        });
    }

    // Retake exam
    btnRetakeExam.addEventListener('click', () => {
        userAnswers = {};
        currentQuestionIndex = 0;
        resultsSection.style.display = 'none';
        preAssessmentCard.style.display = 'block';
        btnStartExam.disabled = false;
        startSpinner.style.display = 'none';
        startBtnText.textContent = '🚀 Start 10-Question Assessment';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Helper functions
    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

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
