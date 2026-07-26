document.getElementById('analyzeBtn').addEventListener('click', async () => {
    const mission = document.getElementById('missionText').value;
    const grant = document.getElementById('grantText').value;
    const apiKey = document.getElementById('apiKey').value;
    const errorContainer = document.getElementById('errorContainer');
    
    errorContainer.classList.add('hidden');
    
    if (!mission || !grant) {
        showError('Please enter both the mission statement and the grant requirements.');
        return;
    }

    const btn = document.getElementById('analyzeBtn');
    const btnText = btn.querySelector('.btn-text');
    const loader = btn.querySelector('.loader');
    const resultsPanel = document.getElementById('resultsPanel');

    // UI Loading State
    let loadingInterval = startLoadingTextAnimation(btnText);
    loader.classList.remove('hidden');
    btn.disabled = true;
    resultsPanel.classList.add('hidden');

    try {
        let analysis;
        
        if (apiKey) {
            // Real API Call
            analysis = await callAnthropicAPI(apiKey, mission, grant);
        } else {
            // Mock Data for Demo
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Advanced Mock Analysis Engine
            const stopWords = new Set(["this", "that", "with", "from", "your", "have", "they", "will", "would", "what", "where", "which", "when", "about", "their", "there", "these", "those", "then", "than", "and", "the", "for", "are", "our"]);
            
            const extractKeywords = text => {
                const words = text.toLowerCase().match(/\b[a-z]{3,}\b/g) || [];
                return words.filter(w => !stopWords.has(w));
            };

            const mWordsArr = extractKeywords(mission);
            const gWordsArr = extractKeywords(grant);
            
            const mWords = new Set(mWordsArr);
            const gWords = new Set(gWordsArr);
            
            let intersection = 0;
            for (let w of gWords) {
                if (mWords.has(w)) intersection++;
            }
            
            let union = new Set([...mWordsArr, ...gWordsArr]).size;
            
            // Jaccard similarity formula (intersection over union)
            const matchRatio = union === 0 ? 0 : intersection / union;
            
            // Multiply by a factor because Jaccard similarity is naturally low for human sentences.
            // A 25% overlap in unique keywords indicates a very strong contextual match.
            let mockScore = Math.round(matchRatio * 400); 
            
            // Clamp score between 0 and 100
            mockScore = Math.max(0, Math.min(100, mockScore));

            let strengths = [];
            let missing = [];

            if (mockScore >= 70) {
                strengths = [
                    "Exceptional alignment with core grant objectives.",
                    "Strong thematic overlap between mission and grant requirements.",
                    "Clear indication of relevant program areas."
                ];
                missing = [
                    "Could explicitly state measurable outcomes to strengthen the application.",
                    "May need to clarify specific budget allocation details."
                ];
            } else if (mockScore >= 35) {
                strengths = [
                    "Partial alignment with some grant goals.",
                    "Touches upon relevant themes."
                ];
                missing = [
                    "Lacks specific focus on primary grant requirements.",
                    "Demographic or regional focus may not fully align.",
                    "Needs stronger connection to key program metrics."
                ];
            } else {
                strengths = [
                    "Organization has a clearly defined mission."
                ];
                missing = [
                    "Fundamental mismatch with grant's core focus.",
                    "Target demographics and program areas do not align.",
                    "Key required terminology is completely absent."
                ];
            }

            analysis = {
                score: mockScore,
                strengths: strengths,
                missing: missing
            };
        }

        renderResults(analysis);
        window.latestAnalysisJSON = analysis; // Store for copying
    } catch (error) {
        showError('Analysis Failed: ' + error.message);
    } finally {
        // Reset UI
        clearInterval(loadingInterval);
        btnText.innerText = 'Initiate Deep Analysis';
        loader.classList.add('hidden');
        btn.disabled = false;
    }
});

function showError(msg) {
    const errorContainer = document.getElementById('errorContainer');
    errorContainer.innerText = msg;
    errorContainer.classList.remove('hidden');
}

function startLoadingTextAnimation(btnTextEl) {
    const texts = ["Parsing Mission...", "Cross-referencing Grant Criteria...", "Generating Match Score..."];
    let i = 0;
    btnTextEl.innerText = texts[0];
    return setInterval(() => {
        i = (i + 1) % texts.length;
        btnTextEl.innerText = texts[i];
    }, 800);
}

// --- NEW UI FEATURES ---

// Load Demo Data
document.getElementById('demoMissionBtn').addEventListener('click', () => {
    document.getElementById('missionText').value = "Our mission is to ensure food security and housing stability for low-income veterans in the Greater Seattle area. We believe that no one who served our country should go hungry or sleep on the streets. Through community outreach, rapid rehousing, and weekly food pantries, we serve over 500 veterans a year.";
});
document.getElementById('demoGrantBtn').addEventListener('click', () => {
    document.getElementById('grantText').value = "The Pacific Northwest Community Foundation is seeking applications for its 2025 Veterans Support Initiative. We will award up to $50,000 to 501(c)(3) nonprofits providing direct, measurable services to military veterans. Priority is given to organizations focusing on mental health counseling, job training, and permanent supportive housing in Washington state. Funds cannot be used for operational overhead.";
});

// Copy Results
document.getElementById('copyResultsBtn').addEventListener('click', (e) => {
    if (window.latestAnalysisJSON) {
        navigator.clipboard.writeText(JSON.stringify(window.latestAnalysisJSON, null, 2));
        const btn = e.currentTarget;
        const originalText = btn.innerHTML;
        btn.innerHTML = 'Copied! ✅';
        setTimeout(() => { btn.innerHTML = originalText; }, 2000);
    }
});

async function callAnthropicAPI(apiKey, mission, grant) {
    const prompt = `You are an expert grant writer. Analyze the following Grant Requirements against our Organization's Mission.
Provide your response strictly in the following JSON format:
{
  "score": <number between 0 and 100 representing match confidence>,
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "missing": ["missing criteria 1", "missing criteria 2"]
}

Grant Requirements:
${grant}

Our Mission:
${mission}`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true' // For demo purposes only
        },
        body: JSON.stringify({
            model: "claude-3-5-sonnet-20240620",
            max_tokens: 1000,
            messages: [{ role: "user", content: prompt }]
        })
    });

    if (!response.ok) {
        throw new Error(`API returned ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    const jsonStr = data.content[0].text;
    
    try {
        return JSON.parse(jsonStr);
    } catch (e) {
        // Fallback parsing if Claude includes extra text
        const match = jsonStr.match(/\{[\s\S]*\}/);
        if (match) return JSON.parse(match[0]);
        throw new Error('Failed to parse API response');
    }
}

function renderResults(analysis) {
    const resultsPanel = document.getElementById('resultsPanel');
    const scoreEl = document.getElementById('matchScore');
    const scoreCircle = document.querySelector('.circle');
    const strengthsList = document.getElementById('strengthsList');
    const missingList = document.getElementById('missingList');

    // Update Score Animation
    let currentScore = 0;
    const targetScore = analysis.score;
    const duration = 1200; // slightly longer, smoother animation
    const step = (targetScore / duration) * 16; // 60fps

    const animateScore = () => {
        currentScore += step;
        if (currentScore > targetScore) currentScore = targetScore;
        
        scoreEl.innerText = Math.round(currentScore);
        
        // Update SVG stroke-dasharray (percentage out of 100)
        scoreCircle.setAttribute('stroke-dasharray', `${currentScore}, 100`);
        
        // Color based on score
        const color = currentScore >= 70 ? 'var(--success)' : (currentScore >= 40 ? 'var(--warning)' : '#ef4444');
        scoreCircle.style.stroke = color;

        if (currentScore < targetScore) {
            requestAnimationFrame(animateScore);
        } else if (targetScore === 0) {
            // Handle edge case where target is 0 so animation loop never triggers correctly
            scoreEl.innerText = 0;
            scoreCircle.setAttribute('stroke-dasharray', `0, 100`);
            scoreCircle.style.stroke = '#ef4444';
        }
    };

    // Update Lists with Staggered Animation
    strengthsList.innerHTML = analysis.strengths.map((s, i) => `<li style="animation-delay: ${i * 0.15}s">${s}</li>`).join('');
    missingList.innerHTML = analysis.missing.map((m, i) => `<li style="animation-delay: ${i * 0.15}s">${m}</li>`).join('');

    resultsPanel.classList.remove('hidden');
    requestAnimationFrame(animateScore);
    
    // Trigger CSS animations on list items
    setTimeout(() => {
        document.querySelectorAll('.result-box li').forEach(li => li.classList.add('visible'));
    }, 50);
}
