export default function limitAiRequests(req, res, next) {
  const minute = Math.floor(Date.now() / 60_000);
  if (minute !== currentMinute) {
    requests.clear();
    currentMinute = minute;
  }

  const count = requests.get(req.user.uid) || 0;
  if (count >= 20) return res.status(429).json({ message: "AI request limit reached. Try again in a minute." });
  requests.set(req.user.uid, count + 1);
  next();
}

let currentMinute;
const requests = new Map();
