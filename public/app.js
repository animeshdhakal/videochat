const socket = io('/')

const peers = {};
const otherVideos = {};
const videos = document.querySelector("#videos");
let localStream = null;

let rtcConfig = {
	iceServers: [{
			urls: "stun:stun.l.google.com:19302"
		},
		{
			urls: "stun:stun1.l.google.com:19302"
		},
		{
			urls: "stun:stun2.l.google.com:19302"
		},
		{
			urls: "stun:stun3.l.google.com:19302"
		},
		{
			urls: "stun:stun4.l.google.com:19302"
		},
		{
			urls: "stun:stun.ekiga.net"
		},
		{
			urls: "stun:stun.schlund.de"
		},
		{
			urls: "stun:stun.voipbuster.com"
		},
		{
			urls: "stun:stun.voipstunt.com"
		},
		{
			urls: "turn:numb.viagenie.ca",
			credential: "animesh",
			username: "dhakalanimesh53@gmail.com"
		}
	]
};

(async() => {
	if (/Android|webOS|iPhone|iPad|Mac|Macintosh|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
		document.querySelector("#switchCamera").style = ""
	} else {
		document.querySelector("#shareScreen").style = ""
	}
	try {
		localStream = await navigator.mediaDevices.getUserMedia({
			video: true,
			audio: true
		});
		const vdo = document.createElement("video");
		vdo.id = "myvideo";
		vdo.muted = true;
		vdo.setAttribute("playsinline", true);
		vdo.srcObject = localStream;
		vdo.onloadedmetadata = () => vdo.play();
		videos.appendChild(vdo);
		document.querySelector("#controls").style.display = "block";
	} catch {
		alert("Camera not available")
	}
})()


socket.on("connect", () => {
	socket.emit("user-joined");

	socket.on("user-joined", id => {
		if (!peers[id]) {
			peers[id] = new RTCPeerConnection(rtcConfig);
			peers[id].onicecandidate = (e) => {
				if (e.candidate) {
					socket.emit("ice", id, {
						candidate: e.candidate.candidate,
						label: e.candidate.sdpMLineIndex
					})
				}
			};
			peers[id].oniceconnectionstatechange = e => console.log(e);
			peers[id].onicecandidateerror = e => console.log(e);

			peers[id].ontrack = (e) => {
				if (!otherVideos[id]) {
					otherVideos[id] = document.createElement("video");
					otherVideos[id].setAttribute("playsinline", true);
					otherVideos[id].onloadedmetadata = () => {
						otherVideos[id].play();
					}
					videos.appendChild(otherVideos[id]);
				}
				otherVideos[id].srcObject = e.streams[0];
			};

			localStream.getTracks().forEach(track => peers[id].addTrack(track, localStream));

			peers[id].createOffer().then(offer => {
				peers[id].setLocalDescription(offer);
				socket.emit("rtcOffer", id, offer);
			})
		}
	})

	socket.on("user-disconnect", id => {
		if (peers[id]) {
			delete peers[id];
		}
		if (otherVideos[id]) {
			otherVideos[id].remove();
			delete otherVideos[id];
		}
	})

	socket.on("rtcOffer", async(id, offer) => {
		if (!peers[id]) {
			peers[id] = new RTCPeerConnection(rtcConfig);
			peers[id].onicecandidate = (e) => {
				if (e.candidate) {
					socket.emit("ice", id, {
						candidate: e.candidate.candidate,
						label: e.candidate.sdpMLineIndex
					})
				}
			};
			peers[id].oniceconnectionstatechange = e => console.log(e);
			peers[id].onicecandidateerror = e => console.log(e);

			peers[id].ontrack = (e) => {
				if (!otherVideos[id]) {
					otherVideos[id] = document.createElement("video");
					otherVideos[id].setAttribute("playsinline", true);
					otherVideos[id].onloadedmetadata = () => {
						otherVideos[id].play();
					}
					videos.appendChild(otherVideos[id]);
				}
				otherVideos[id].srcObject = e.streams[0];
			};

			localStream.getTracks().forEach(track => peers[id].addTrack(track, localStream));

			await peers[id].setRemoteDescription(new RTCSessionDescription(offer));
			const answer = await peers[id].createAnswer();
			await peers[id].setLocalDescription(answer);
			socket.emit("rtcAnswer", id, answer);
		}
	})

	socket.on("rtcAnswer", async(id, answer) => {
		peers[id].setRemoteDescription(new RTCSessionDescription(answer));
	})

	socket.on("ice", (id, ice) => {
		peers[id].addIceCandidate(new RTCIceCandidate({
			candidate: ice.candidate,
			sdpMLineIndex: ice.label
		}))
	})
})

let isMuted = false;
const audioControl = () => {
	document.querySelector('#audiocon').classList = isMuted ? "" : "disabled"
	localStream.getAudioTracks()[0].enabled = isMuted;
	isMuted = !isMuted;
}

let isVideo = false;
const videoControl = () => {
	document.querySelector('#videocon').classList = isVideo ? "" : "disabled"
	localStream.getVideoTracks()[0].enabled = isVideo;
	isVideo = !isVideo;
}

let front = false;
const switchCamera = async() => {

	try {
		const constraints = {
			video: front ? true : {
				facingMode: "environment"
			},
			audio: true
		};

		const stream = await navigator.mediaDevices.getUserMedia(constraints)
		localStream = stream;

		stream.getTracks().forEach(function (track) {
			Object.keys(peers).forEach(function (key) {
				var sender = peers[key].getSenders().find(function (s) {
					return s.track.kind == track.kind;
				});
				sender.replaceTrack(track);
			});
		});
		const myvideo = document.querySelector("#myvideo");
		myvideo.srcObject = localStream;
		myvideo.onloadedmetadata = () => myvideo.play();
		front = true;
	} catch (e) {
		console.log(e)
	}
}

let screenShare = false;
const shareScreen = () => {
	if (!screenShare) {
		navigator.mediaDevices.getDisplayMedia().then(stream => {
			localStream = stream;
			const myvideo = document.querySelector("#myvideo");
			myvideo.srcObject = localStream;
			myvideo.onloadedmetadata = () => myvideo.play();
			stream.getTracks().forEach(function (track) {
				Object.keys(peers).forEach(function (key) {
					var sender = peers[key].getSenders().find(function (s) {
						return s.track.kind == track.kind;
					});
					sender.replaceTrack(track);
				});
			});
			localStream.getVideoTracks()[0].onended = async function () {
				await switchCamera();
				document.querySelector("#videocon").click();
			};
		})
	}
}