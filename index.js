const express = require("express")
const app = express()
const http = require("http").createServer(app)
const io = require("socket.io")(http)

app.use(express.static("public"))

io.on("connection", socket =>{
  socket.on("user-joined", ()=>{
    socket.on("disconnect", ()=>{
      io.emit("user-disconnect", socket.id);
    })
    socket.broadcast.emit("user-joined", socket.id);
  })

  socket.on("rtcOffer", (id, offer)=>{
    socket.to(id).emit("rtcOffer", socket.id, offer);
  })

  socket.on("rtcAnswer", (id, answer)=>{
    socket.to(id).emit("rtcAnswer", socket.id, answer);
  })

  socket.on("ice", (id, ice)=>{
    socket.to(id).emit("ice", socket.id, ice);
  })
})

http.listen(3000)