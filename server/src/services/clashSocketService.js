import admin from "../config/firebase.js";
import { joinClash, setClashReady, setClashProgress, submitClash } from "./clashMatchService.js";

export function initClashSocket(io) {
  const namespace = io.of("/clash");

  namespace.use(async (socket, next) => {
    try {
      socket.data.user = await admin.auth().verifyIdToken(socket.handshake.auth.token);
      next();
    } catch {
      next(new Error("Authentication required."));
    }
  });

  namespace.on("connection", (socket) => {
    const user = socket.data.user;
    const register = (event, action) => {
      socket.on(event, async (payload, acknowledge) => {
        try {
          if (user.exp * 1000 <= Date.now()) throw Object.assign(new Error("Reconnect to authenticate."), { status: 401 });
          if (!payload || (event !== "join_room" && !socket.rooms.has(payload.roomCode))) {
            throw Object.assign(new Error("Join the room first."), { status: 403 });
          }
          await action(payload);
          if (typeof acknowledge === "function") acknowledge({ ok: true });
        } catch (error) {
          if (!error.status) console.error(event, error);
          const message = error.status ? error.message : "The room action failed. Please retry.";
          socket.emit("clash_error", { message });
          if (typeof acknowledge === "function") acknowledge({ ok: false, message });
        }
      });
    };

    register("join_room", async ({ roomCode }) => {
      const data = await joinClash(roomCode, user);
      if (socket.data.roomCode && socket.data.roomCode !== roomCode) await socket.leave(socket.data.roomCode);
      await socket.join(roomCode);
      socket.data.roomCode = roomCode;
      namespace.to(roomCode).emit("room_updated", data);
    });

    register("toggle_ready", async ({ roomCode, ready }) => {
      const { started, questions, ...data } = await setClashReady(roomCode, user.uid, ready);
      namespace.to(roomCode).emit("room_updated", data);
      if (started) namespace.to(roomCode).emit("match_started", { questions, durationSeconds: questions.length * 180, matchType: data.room.match_type });
    });

    register("update_progress", async ({ roomCode, questionIndex }) => {
      await setClashProgress(roomCode, user.uid, questionIndex);
      socket.to(roomCode).emit("opponent_progress", { userId: user.uid, questionIndex });
    });

    register("submit_answers", async ({ roomCode, answers }) => {
      const result = await submitClash(roomCode, user.uid, answers, (participants, allSubmitted) => {
        namespace.to(roomCode).emit("participant_submitted", { userId: user.uid, participants });
        if (allSubmitted) namespace.to(roomCode).emit("evaluating_match", { message: "Evaluating match..." });
      });
      if (result) namespace.to(roomCode).emit("match_completed", { result });
    });
  });

  return namespace;
}
