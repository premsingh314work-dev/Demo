import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

const activeNodes = {}; 

io.on('connection', (socket) => {
  console.log('⚡ New device connected:', socket.id);

  socket.on('join-mesh', (userData) => {
    activeNodes[socket.id] = { ...userData, socketId: socket.id };
    socket.broadcast.emit('node-joined', activeNodes[socket.id]);
    socket.emit('current-nodes', activeNodes);
  });

  socket.on('webrtc-offer', (data) => {
    io.to(data.targetSocketId).emit('webrtc-offer', {
      sdp: data.sdp,
      callerId: socket.id
    });
  });

  // 🔥 THIS WAS THE BUG. It MUST use targetSocketId to match the client.
  socket.on('webrtc-answer', (data) => {
    io.to(data.targetSocketId).emit('webrtc-answer', {
      sdp: data.sdp,
      answererId: socket.id
    });
  });

  socket.on('ice-candidate', (data) => {
    io.to(data.targetSocketId).emit('ice-candidate', {
      candidate: data.candidate,
      senderId: socket.id
    });
  });

  socket.on('disconnect', () => {
    delete activeNodes[socket.id];
    io.emit('node-disconnected', socket.id);
  });
});

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
});