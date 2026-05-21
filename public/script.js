const socket = io('/');
const videoGrid = document.getElementById('video-grid');

// Peer connection for WebRTC
const myPeer = new Peer(undefined, {
  path: '/peerjs',
  host: window.location.hostname,
  port: window.location.port || (window.location.protocol === 'https:' ? 443 : 80)
});

let myVideoStream;
const myVideo = document.createElement('video');
myVideo.muted = true; // Mute our own video for ourselves to avoid echo

const peers = {};

const constraints = {
    audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
    },
    video: {
        width: { ideal: 1920 },
        height: { ideal: 1080 },
        frameRate: { ideal: 60 }
    }
};

const startStream = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    return stream;
  } catch (err) {
    console.warn("High quality camera request failed, falling back to basic audio/video", err);
    try {
        // Fallback: just get any audio/video available
        const fallbackStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        return fallbackStream;
    } catch(err2) {
        console.warn("Camera failed entirely, falling back to audio only", err2);
        try {
            // Fallback: just audio
            const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            // create empty video track so logic doesn't break
            const canvas = document.createElement('canvas');
            canvas.width = 640; canvas.height = 480;
            const emptyVideoTrack = canvas.captureStream().getVideoTracks()[0];
            audioStream.addTrack(emptyVideoTrack);
            return audioStream;
        } catch(err3) {
            console.error("Failed to get any media devices", err3);
            return null;
        }
    }
  }
}

startStream().then(stream => {
  if (!stream) return;
  myVideoStream = stream;
  addVideoStream(myVideo, stream, "You");

  // When another peer calls us, answer it and stream our video to them
  myPeer.on('call', call => {
    call.answer(stream);
    const video = document.createElement('video');
    call.on('stream', userVideoStream => {
      addVideoStream(video, userVideoStream, call.peer);
    });
    
    // Store peer so we can manage tracks
    peers[call.peer] = call;
  });

  socket.on('user-connected', userId => {
    // connect to new user with slight delay so they are ready
    setTimeout(() => {
        connectToNewUser(userId, stream);
    }, 1000);
  });
  
  // chat input
  let text = document.getElementById('chat_message');
  document.querySelector('html').addEventListener('keydown', function (e) {
    if (e.which == 13 && text.value.length !== 0) {
      socket.emit('message', text.value);
      text.value = '';
    }
  });

  socket.on("createMessage", message => {
    let ul = document.querySelector('.messages');
    let li = document.createElement('li');
    li.innerHTML = `
        <div class="space-y-1">
            <span class="font-semibold text-xs text-primary">User</span>
            <div class="bg-surface-container-high rounded-xl p-3 font-normal text-sm border border-white/5">
                ${message}
            </div>
        </div>`;
    ul.append(li);
    scrollToBottom();
  })
}).catch(err => {
    console.error('Failed to get local stream', err);
});

socket.on('user-disconnected', userId => {
  if (peers[userId]) peers[userId].close();
});

myPeer.on('open', id => {
  socket.emit('join-room', ROOM_ID, id);
});

function connectToNewUser(userId, stream) {
  const call = myPeer.call(userId, stream);
  const video = document.createElement('video');
  call.on('stream', userVideoStream => {
    addVideoStream(video, userVideoStream, userId);
  });
  call.on('close', () => {
    // remove the wrapper container instead of just the video
    if(video.parentElement && video.parentElement.classList.contains('video-container')) {
        video.parentElement.remove();
    } else {
        video.remove();
    }
  });

  peers[userId] = call;
}

function addVideoStream(video, stream, label="User") {
  video.srcObject = stream;
  video.addEventListener('loadedmetadata', () => {
    video.play();
  });
  
  // Create the container matching the design
  const container = document.createElement('div');
  container.className = 'video-container shadow-2xl relative group';
  
  // Add the label overlay
  const labelDiv = document.createElement('div');
  labelDiv.className = 'absolute bottom-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface/60 backdrop-blur-md border border-white/10 z-10';
  labelDiv.innerHTML = `
      <span class="material-symbols-outlined text-[18px] text-primary" style="font-variation-settings: 'FILL' 1;">mic</span>
      <span class="font-medium text-[14px]">${label}</span>
  `;
  
  container.append(video);
  container.append(labelDiv);
  videoGrid.append(container);
}

const scrollToBottom = () => {
  var d = document.querySelector('.messages').parentElement;
  d.scrollTop = d.scrollHeight;
}

// Mute our audio
const muteUnmute = () => {
  if (!myVideoStream || myVideoStream.getAudioTracks().length === 0) return;
  const enabled = myVideoStream.getAudioTracks()[0].enabled;
  if (enabled) {
    myVideoStream.getAudioTracks()[0].enabled = false;
    setUnmuteButton();
  } else {
    setMuteButton();
    myVideoStream.getAudioTracks()[0].enabled = true;
  }
}

// Stop our video
const playStop = () => {
  if (!myVideoStream || myVideoStream.getVideoTracks().length === 0) return;
  let enabled = myVideoStream.getVideoTracks()[0].enabled;
  if (enabled) {
    myVideoStream.getVideoTracks()[0].enabled = false;
    setPlayVideo();
  } else {
    setStopVideo();
    myVideoStream.getVideoTracks()[0].enabled = true;
  }
}

const setMuteButton = () => {
  const html = `
    <span class="material-symbols-outlined text-on-surface transition-colors" style="font-variation-settings: 'FILL' 1;">mic</span>
  `;
  const btn = document.querySelector('.main__mute_button');
  btn.innerHTML = html;
  btn.classList.remove('bg-error/20');
}

const setUnmuteButton = () => {
  const html = `
    <span class="material-symbols-outlined text-error transition-colors" style="font-variation-settings: 'FILL' 1;">mic_off</span>
  `;
  const btn = document.querySelector('.main__mute_button');
  btn.innerHTML = html;
  btn.classList.add('bg-error/20');
}

const setStopVideo = () => {
  const html = `
    <span class="material-symbols-outlined text-on-surface transition-colors" style="font-variation-settings: 'FILL' 1;">videocam</span>
  `;
  const btn = document.querySelector('.main__video_button');
  btn.innerHTML = html;
  btn.classList.remove('bg-error/20');
}

const setPlayVideo = () => {
  const html = `
  <span class="material-symbols-outlined text-error transition-colors" style="font-variation-settings: 'FILL' 1;">videocam_off</span>
  `;
  const btn = document.querySelector('.main__video_button');
  btn.innerHTML = html;
  btn.classList.add('bg-error/20');
}

let screenStream;

const shareScreen = async () => {
  try {
    if (!screenStream) {
      screenStream = await navigator.mediaDevices.getDisplayMedia({ cursor: true });
      const videoTrack = screenStream.getVideoTracks()[0];
      
      for (let peerId in peers) {
        let sender = peers[peerId].peerConnection.getSenders().find(function(s) {
          return s.track.kind === videoTrack.kind;
        });
        if (sender) {
          sender.replaceTrack(videoTrack);
        }
      }

      videoTrack.onended = () => {
        stopScreenShare();
      };
      
      document.querySelector('.main__screen_button').classList.add('bg-primary/20', 'border', 'border-primary');
    } else {
      stopScreenShare();
    }
  } catch (err) {
    console.error("Error sharing screen: ", err);
  }
}

const stopScreenShare = () => {
  if(myVideoStream && myVideoStream.getVideoTracks().length > 0) {
      const videoTrack = myVideoStream.getVideoTracks()[0];
      for (let peerId in peers) {
        let sender = peers[peerId].peerConnection.getSenders().find(function(s) {
          return s.track.kind === videoTrack.kind;
        });
        if (sender) {
          sender.replaceTrack(videoTrack);
        }
      }
  }
  if(screenStream) {
    screenStream.getTracks().forEach(track => track.stop());
    screenStream = null;
  }
  document.querySelector('.main__screen_button').classList.remove('bg-primary/20', 'border', 'border-primary');
}

// Leave Meeting
document.querySelector('.leave_meeting').addEventListener('click', () => {
    window.location.href = '/'; // redirect to home, which will redirect to new meeting
});

// Recording Implementation
let mediaRecorder;
let recordedChunks = [];
let isRecording = false;

const toggleRecording = async () => {
  const badge = document.getElementById('rec_badge');
  const btn = document.querySelector('.main__record_button span');
  
  if (!isRecording) {
    try {
      // Capture the screen/tab audio and video for the recording
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      });
      
      const options = { mimeType: 'video/webm; codecs=vp9' };
      mediaRecorder = new MediaRecorder(stream, options);
      
      mediaRecorder.ondataavailable = function(event) {
        if (event.data.size > 0) {
          recordedChunks.push(event.data);
        }
      };
      
      mediaRecorder.onstop = function() {
        const blob = new Blob(recordedChunks, {
          type: 'video/webm'
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        document.body.appendChild(a);
        a.style = 'display: none';
        a.href = url;
        a.download = 'meeting_recording.webm';
        a.click();
        window.URL.revokeObjectURL(url);
        
        // Reset state
        recordedChunks = [];
        isRecording = false;
        badge.classList.add('hidden');
        btn.classList.remove('text-error');
        btn.classList.add('text-on-surface');
      };
      
      mediaRecorder.start();
      isRecording = true;
      badge.classList.remove('hidden');
      btn.classList.remove('text-on-surface');
      btn.classList.add('text-error');

      // Stop recording automatically if user stops sharing the screen
      stream.getVideoTracks()[0].onended = () => {
         if(isRecording) {
            mediaRecorder.stop();
         }
      }

    } catch (err) {
      console.error("Error starting recording:", err);
    }
  } else {
    mediaRecorder.stop();
  }
}
