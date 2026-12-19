const names = `${wedding.firstName} & ${wedding.secondName}`;
const ceremony = wedding.events.find(event => event.isWedding);
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});
const monthYearFormat = new Intl.DateTimeFormat("en-GB", {
  month: "long", year: "numeric", timeZone: "UTC",
});
const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata",
});
const fields = {
  first: wedding.firstName,
  second: wedding.secondName,
  names,
  grandmother: wedding.grandmother,
  grandfather: wedding.grandfather,
  "bride-parents": wedding.brideParents,
  "groom-parents": wedding.groomParents,
  city: wedding.city,
  "closing-note": wedding.copy.closingNote,
  invocation: wedding.copy.invocation,
  blessing: wedding.copy.blessing,
  invitation: wedding.copy.invitation,
  "sign-off": wedding.copy.signOff,
  "sign-off-family": wedding.copy.signOffFamily,
};

for (const [field, value] of Object.entries(fields)) {
  document.querySelectorAll(`[data-${field}]`).forEach(element => {
    element.textContent = value;
  });
}

document.title = `${names} | Wedding Invitation`;
const weddingDate = dateFormat.format(new Date(ceremony.date));
document.querySelectorAll("[data-wedding-date]").forEach(date => {
  date.dateTime = ceremony.date;
  date.textContent = weddingDate;
});

function eventLocation(event) {
  return event.address ? `${event.venue}, ${event.address}` : event.venue;
}

function calendarTime(value) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function calendarText(value) {
  return value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
}

function eventStart(event) {
  return new Date(`${event.date}T${event.time}:00+05:30`);
}

function calendarFile(event) {
  const eventId = encodeURIComponent(`${names}-${event.name}-${event.date}`);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wedding Invitation//Events//EN",
    "BEGIN:VEVENT",
    `UID:${eventId}@wedding-invitation`,
    `DTSTAMP:${calendarTime(new Date())}`,
    event.time ? `DTSTART:${calendarTime(eventStart(event))}` : `DTSTART;VALUE=DATE:${event.date.replace(/-/g, "")}`,
    `SUMMARY:${calendarText(`${names} — ${event.name}`)}`,
    `LOCATION:${calendarText(eventLocation(event))}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];

  return URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }));
}

const weddingDetails = document.querySelector("#celebrations");
const eventDate = weddingDetails.querySelector(".event-date");
eventDate.dateTime = ceremony.date;
eventDate.querySelector(".event-day").textContent = Number(ceremony.date.slice(-2));
eventDate.querySelector(".event-month").textContent = monthYearFormat.format(new Date(ceremony.date));

const eventTime = weddingDetails.querySelector(".event-time");
eventTime.textContent = ceremony.time ? timeFormat.format(eventStart(ceremony)) : "";
eventTime.hidden = !ceremony.time;
weddingDetails.querySelector(".event-venue").textContent = ceremony.venue;

const address = weddingDetails.querySelector(".event-address");
address.textContent = ceremony.address || "";
address.hidden = !ceremony.address;

for (const artwork of weddingDetails.querySelectorAll(".event-art")) {
  if (ceremony.artwork) artwork.src = ceremony.artwork;
  artwork.hidden = !ceremony.artwork;
}

const download = weddingDetails.querySelector(".calendar-link");
download.href = calendarFile(ceremony);
download.download = "wedding.ics";
download.hidden = false;

const maps = new URL("https://www.google.com/maps/search/");
maps.searchParams.set("api", "1");
maps.searchParams.set("query", eventLocation(ceremony));
const directions = weddingDetails.querySelector(".directions-link");
directions.href = maps.href;
directions.setAttribute("aria-label", `Open ${ceremony.venue} in Google Maps`);

const countdown = document.querySelector("#countdown-clock");
const countdownComplete = document.querySelector("#countdown-complete");
const countdownFields = ["days", "hours", "minutes", "seconds"].map(id => document.getElementById(id));
const targetTime = eventStart(ceremony).getTime();
let countdownTimer;
function updateCountdown() {
  const remaining = Math.max(0, Math.ceil((targetTime - Date.now()) / 1000));
  if (remaining === 0) {
    countdown.hidden = true;
    countdownComplete.hidden = false;
    window.clearInterval(countdownTimer);
    return;
  }

  countdown.hidden = false;
  const values = [Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24,
    Math.floor(remaining / 60) % 60, remaining % 60];
  countdownFields.forEach((element, index) => {
    element.textContent = String(values[index]).padStart(2, "0");
  });
}
countdownTimer = window.setInterval(updateCountdown, 1000);
updateCountdown();

const calendar = document.querySelector("#date-calendar");
const calendarDate = document.querySelector("#calendar-wedding-date");
const calendarDays = document.querySelector("#calendar-days");
const ceremonyDate = new Date(ceremony.date);
const ceremonyDay = ceremonyDate.getUTCDate();
const firstOfMonth = new Date(ceremonyDate);
firstOfMonth.setUTCDate(1);
const lastOfMonth = new Date(ceremonyDate);
lastOfMonth.setUTCMonth(ceremonyDate.getUTCMonth() + 1, 0);
const emptyDays = (firstOfMonth.getUTCDay() + 6) % 7;

document.querySelector("#calendar-month").textContent = new Intl.DateTimeFormat("en-GB", {
  month: "long", year: "numeric", timeZone: "UTC",
}).format(ceremonyDate);
for (let day = 1 - emptyDays; day <= lastOfMonth.getUTCDate(); day++) {
  const cell = document.createElement("span");
  if (day > 0) cell.textContent = day;
  if (day === ceremonyDay) {
    cell.classList.add("calendar-wedding-day");
    const heart = document.createElement("span");
    heart.className = "calendar-wedding-heart";
    const shape = document.createElement("span");
    shape.className = "date-heart-shape";
    heart.append(shape);
    cell.append(heart);
  }
  calendarDays.append(cell);
}

document.querySelector("#calendar-wedding-download").href = calendarFile(ceremony);
const revealButton = document.querySelector("#reveal-date");
document.querySelector("#date-fallback").hidden = true;
revealButton.hidden = false;
revealButton.addEventListener("click", () => {
  calendar.hidden = false;
  revealButton.setAttribute("aria-expanded", "true");
  revealButton.hidden = true;
  calendarDate.focus({ preventScroll: true });
  calendar.closest(".date-calendar-frame").scrollIntoView({ block: "center" });
});

const soundtrack = wedding.music;
const music = document.querySelector("#wedding-music");
const musicControl = document.querySelector("#music-control");
const musicLabel = document.querySelector("#music-label");
let musicPausedByGuest = false;

function updateMusicControl() {
  const playing = !music.paused;
  musicControl.classList.toggle("is-playing", playing);
  if (playing) {
    musicLabel.textContent = "Music on";
    musicControl.setAttribute("aria-label", "Music on. Pause music");
  } else {
    const label = musicPausedByGuest ? "Music off" : "Tap for music";
    musicLabel.textContent = label;
    musicControl.setAttribute("aria-label", `${label}. Play music`);
  }
}

function playMusic() {
  if (!soundtrack.audioFile) return;
  return music.play().catch(updateMusicControl);
}

if (soundtrack.audioFile) {
  music.src = soundtrack.audioFile;
  music.volume = .35;
  musicControl.hidden = false;
  musicControl.title = soundtrack.title;
  music.addEventListener("play", updateMusicControl);
  music.addEventListener("pause", updateMusicControl);
  musicControl.addEventListener("click", () => {
    musicPausedByGuest = !music.paused;
    if (musicPausedByGuest) music.pause();
    else playMusic();
  });
}

const intro = document.querySelector("#intro");
const cover = document.querySelector("#wedding-cover");
const weddingAnimation = document.querySelector("#wedding-animation");
const coverVideo = document.querySelector("#cover-video");
if (wedding.coverVideo.file) coverVideo.src = wedding.coverVideo.file;
const heading = document.querySelector("#couple");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let reduceMotion = motionPreference.matches;

function showCoverVideo(visible) {
  coverVideo.hidden = !visible;
  weddingAnimation.hidden = visible;
  cover.classList.toggle("video-includes-text", visible && wedding.coverVideo.includesWeddingText);
}

function updateCoverMotion() {
  const animated = !intro.open && !reduceMotion;
  if (animated && wedding.coverVideo.file) {
    coverVideo.play().then(() => {
      if (!reduceMotion && !intro.open) showCoverVideo(true);
    }).catch(() => showCoverVideo(false));
  } else if (wedding.coverVideo.file) {
    coverVideo.pause();
    showCoverVideo(false);
  }
}
coverVideo.addEventListener("error", () => showCoverVideo(false));

const detailsSection = document.querySelector("#blessings");
const canObserve = "IntersectionObserver" in window;
const videoSections = new Map([
  [detailsSection, {
    visible: !canObserve,
    videos: [document.querySelector("#details-video"), document.querySelector("#details-video-fill")],
  }],
]);

function updateBackgroundVideos() {
  for (const section of videoSections.values()) {
    const shouldPlay = section.visible && !intro.open && !reduceMotion;
    for (const video of section.videos) {
      if (shouldPlay) {
        video.play().then(() => {
          if (section.visible && !intro.open && !reduceMotion) video.hidden = false;
        }).catch(() => {});
      } else {
        video.pause();
        if (reduceMotion) video.hidden = true;
      }
    }
  }
}

if (canObserve) {
  const videoObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      videoSections.get(entry.target).visible = entry.isIntersecting;
    }
    updateBackgroundVideos();
  });
  for (const section of videoSections.keys()) videoObserver.observe(section);
}

function applyMotionPreference() {
  document.documentElement.classList.toggle("reduce-motion", reduceMotion);
  updateCoverMotion();
  updateBackgroundVideos();
}

function changeMotionPreference(event) {
  reduceMotion = event.matches;
  applyMotionPreference();
}
if (motionPreference.addEventListener) motionPreference.addEventListener("change", changeMotionPreference);
else if (motionPreference.addListener) motionPreference.addListener(changeMotionPreference);
let openingInvitation = false;
async function openInvitation() {
  if (openingInvitation) return;
  openingInvitation = true;
  if (soundtrack.audioFile && !musicPausedByGuest) {
    await Promise.race([
      playMusic(),
      new Promise(resolve => window.setTimeout(resolve, 1200)),
    ]);
  }
  intro.close();
  if (soundtrack.audioFile) document.body.append(musicControl);
  cover.classList.add("cover-opened");
  heading.focus({ preventScroll: true });
  updateCoverMotion();
  updateBackgroundVideos();
}
const openButton = document.querySelector("#open-invitation");
openButton.addEventListener("click", openInvitation);
intro.addEventListener("cancel", event => {
  event.preventDefault();
  openInvitation();
});
if (!location.hash && typeof intro.showModal === "function") {
  if (soundtrack.audioFile) intro.append(musicControl);
  intro.showModal();
}
if (soundtrack.audioFile) {
  document.addEventListener("click", event => {
    if (musicControl.contains(event.target) || openButton.contains(event.target)) return;
    if (music.paused && !musicPausedByGuest) playMusic();
  }, { capture: true, once: true });
  playMusic();
}
applyMotionPreference();

if ("IntersectionObserver" in window) {
  const countdownCaption = document.querySelector(".countdown-caption");
  const spokenCaption = document.createElement("span");
  spokenCaption.className = "visually-hidden";
  spokenCaption.textContent = countdownCaption.textContent.trim();
  let wordIndex = 0;
  for (const line of countdownCaption.querySelectorAll(".countdown-caption-line")) {
    const words = line.textContent.trim().split(/\s+/);
    line.setAttribute("aria-hidden", "true");
    line.textContent = "";
    words.forEach((word, index) => {
      if (index > 0) line.append(" ");
      const token = document.createElement("span");
      token.className = "countdown-word";
      token.style.setProperty("--word-delay", `${wordIndex * 115}ms`);
      token.textContent = word;
      wordIndex += 1;
      line.append(token);
    });
  }
  countdownCaption.prepend(spokenCaption);

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("arrived");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.24 });
  observer.observe(countdownCaption);
  document.querySelector(".closing-frame").classList.add("awaiting-reveal");
  document.querySelectorAll(".details-copy, .event-schedule, .event-details, .countdown-clock, .closing-frame, .closing-rsvp")
    .forEach(element => observer.observe(element));
}
