// frontend logic for interacting with our backend API and updating the DOM

const usernameInput = document.getElementById('usernameInput');
const searchButton = document.getElementById('searchButton');

searchButton.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    if (username) {
        fetchUser(username);
    }
});

usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchButton.click();
    }
});

async function fetchUser(username) {
    // clear previous error
    document.getElementById('error-message').textContent = '';
    const startTime = performance.now();
    try {
        const profileResp = await fetch(`/api/profile/${username}`);
        if (!profileResp.ok) throw new Error('Profile not found');
        const profile = await profileResp.json();

        const reposResp = await fetch(`/api/repos/${username}`);
        const repos = reposResp.ok ? await reposResp.json() : [];

        const eventsResp = await fetch(`/api/events/${username}`);
        const events = eventsResp.ok ? await eventsResp.json() : [];

        const endTime = performance.now();
        const latency = Math.round(endTime - startTime);
        document.getElementById('latency').textContent = latency;

        updateUI(profile, repos, events);
    } catch (err) {
        console.error(err);
        document.getElementById('error-message').textContent = err.message;
        // hide profile grid, show empty state on error
        document.getElementById('profile-grid').classList.add('hidden');
        document.getElementById('empty-state').classList.remove('hidden');
    }
}

function updateUI(profile, repos, events) {
    // show profile grid, hide empty state
    document.getElementById('profile-grid').classList.remove('hidden');
    document.getElementById('empty-state').classList.add('hidden');
    
    document.getElementById('avatar').src = profile.avatar_url;
    document.getElementById('name').textContent = profile.name || profile.login;
    document.getElementById('user').textContent = '@' + profile.login;
    const profileLink = document.getElementById('profile-link');
    profileLink.href = profile.html_url;
    profileLink.classList.remove('hidden');
    document.getElementById('bio').textContent = profile.bio || '';

    document.getElementById('repo-count').textContent = profile.public_repos;
    document.getElementById('gist-count').textContent = profile.public_gists;
    document.getElementById('followers-count').textContent = profile.followers;
    document.getElementById('following-count').textContent = profile.following;

    // compute loose metrics
    document.getElementById('public-score').textContent = (
        profile.followers * 2 + profile.public_repos
    ).toLocaleString();
    // approximate commits: using stargazers across repos as a proxy
    const commitApprox = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
    document.getElementById('commit-count').textContent = commitApprox.toLocaleString();

    // identity details - make links clickable
    const websiteEl = document.getElementById('website');
    const twitterEl = document.getElementById('twitter');
    
    if (profile.blog) {
        websiteEl.href = profile.blog.startsWith('http') ? profile.blog : 'https://' + profile.blog;
        websiteEl.textContent = profile.blog;
    } else {
        websiteEl.textContent = '—';
        websiteEl.href = '#';
    }

    document.getElementById('location').textContent = profile.location || '—';
    
    if (profile.twitter_username) {
        twitterEl.href = `https://twitter.com/${profile.twitter_username}`;
        twitterEl.textContent = '@' + profile.twitter_username;
    } else {
        twitterEl.textContent = '—';
        twitterEl.href = '#';
    }

    // profile analysis based on repo languages
    const analysisEl = document.getElementById('bio');
    if (repos && repos.length) {
        const langCount = {};
        repos.forEach(r => {
            if (r.language) {
                langCount[r.language] = (langCount[r.language] || 0) + 1;
            }
        });
        const langs = Object.entries(langCount)
            .sort((a, b) => b[1] - a[1])
            .map(e => e[0]);
        if (langs.length) {
            analysisEl.textContent =
                `Main languages: ${langs.slice(0, 3).join(', ')}.`;
        }
    }

    const reposContainer = document.getElementById('repos-container');
    const repoList = document.getElementById('repo-list');
    repoList.innerHTML = '';

    if (repos && repos.length) {
        reposContainer.classList.remove('hidden');
        repos.slice(0, 10).forEach(r => {
            const li = document.createElement('li');
            li.innerHTML = `<a href="${r.html_url}" target="_blank" class="text-blue-400 hover:underline font-semibold">${r.name}</a>` +
                (r.description ? `<span class="text-slate-400"> – ${r.description}</span>` : '') +
                `<div class="text-xs text-slate-500 mono mt-1">` +
                `${r.language ? r.language + ' | ' : ''}` +
                `★ ${r.stargazers_count} | Forks: ${r.forks_count}` +
                `</div>`;
            repoList.appendChild(li);
        });
    } else {
        reposContainer.classList.add('hidden');
    }

    // events
    const eventsContainer = document.getElementById('events-container');
    const eventsList = document.getElementById('events-list');
    eventsList.innerHTML = '';
    if (events && events.length) {
        eventsContainer.classList.remove('hidden');
        events.slice(0, 5).forEach(ev => {
            const li = document.createElement('li');
            let title = ev.type.replace(/([A-Z])/g, ' $1');
            title = title.replace('Event', '').trim();
            const repoName = ev.repo && ev.repo.name ? ev.repo.name : '';
            li.textContent = `${title} ${repoName}`;
            eventsList.appendChild(li);
        });
    } else {
        eventsContainer.classList.add('hidden');
    }

    // contributions analytics
    let pushCount = 0, prCount = 0, issueCount = 0, createCount = 0;
    if (events && events.length) {
        events.forEach(ev => {
            if (ev.type === 'PushEvent') pushCount++;
            if (ev.type === 'PullRequestEvent') prCount++;
            if (ev.type === 'IssuesEvent') issueCount++;
            if (ev.type === 'CreateEvent') createCount++;
        });
    }

    const contribContainer = document.getElementById('contributions-container');
    if (events && events.length > 0) {
        contribContainer.classList.remove('hidden');
        document.getElementById('push-count').textContent = pushCount;
        document.getElementById('pr-count').textContent = prCount;
        document.getElementById('issue-count').textContent = issueCount;
        document.getElementById('create-count').textContent = createCount;
    } else {
        contribContainer.classList.add('hidden');
    }
}
