// import React, { useState, useEffect, useRef } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   Modal,
//   Alert,
//   Dimensions,
//   Platform,
// } from 'react-native';
// import { MaterialIcons, FontAwesome } from '@expo/vector-icons';
// import { Socket } from 'socket.io-client';

// const { width, height } = Dimensions.get('window');

// interface VideoCallProps {
//   visible: boolean;
//   onClose: () => void;
//   momentId: string | null;
//   isCallInitiator: boolean;
//   roomId: string | null;
//   socket: Socket | null;
// }

// type CallStatus = 'connecting' | 'waiting' | 'connected' | 'ended' | 'error';

// type CameraType = 'front' | 'back';

// const VideoCall: React.FC<VideoCallProps> = ({
//   visible,
//   onClose,
//   momentId,
//   isCallInitiator,
//   roomId,
//   socket,
// }) => {
//   const [cameraType, setCameraType] = useState<CameraType>('front');
//   const [isMuted, setIsMuted] = useState<boolean>(false);
//   const [isVideoOn, setIsVideoOn] = useState<boolean>(true);
//   const [callStatus, setCallStatus] = useState<CallStatus>('connecting');

//   const peerConnectionRef = useRef<RTCPeerConnection | null>(null);

//   useEffect(() => {
//     if (visible) {
//       initializeCall();
//     } else {
//       cleanupCall();
//     }

//     return () => {
//       cleanupCall();
//     };
//   }, [visible]);

//   const initializeCall = async (): Promise<void> => {
//     try {
//       setCallStatus('connecting');

//       if (!roomId || !socket) {
//         Alert.alert('Error', 'Unable to start video call');
//         onClose();
//         return;
//       }

//       // Join the video call room
//       socket.emit('join-video-call', {
//         roomId,
//         userId: 'anonymous'
//       });

//       // Initialize WebRTC (simplified)
//       await setupWebRTC();

//       if (isCallInitiator) {
//         setCallStatus('waiting');
//       } else {
//         setCallStatus('connected');
//       }

//     } catch (error) {
//       console.error('Error initializing call:', error);
//       setCallStatus('error');
//       Alert.alert('Error', 'Failed to start video call');
//     }
//   };

//   const setupWebRTC = async (): Promise<void> => {
//     try {
//       // Create peer connection
//       const configuration: RTCConfiguration = {
//         iceServers: [
//           { urls: 'stun:stun.l.google.com:19302' },
//           { urls: 'stun:stun1.l.google.com:19302' }
//         ]
//       };

//       peerConnectionRef.current = new RTCPeerConnection(configuration);

//       // Set up socket event listeners for WebRTC signaling
//       if (socket) {
//         socket.on('offer', async (data: { offer: RTCSessionDescriptionInit; from: string }) => {
//           if (peerConnectionRef.current) {
//             await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(data.offer));
//             const answer = await peerConnectionRef.current.createAnswer();
//             await peerConnectionRef.current.setLocalDescription(answer);

//             socket.emit('answer', {
//               roomId,
//               answer: answer
//             });
//           }
//         });

//         socket.on('answer', async (data: { answer: RTCSessionDescriptionInit; from: string }) => {
//           if (peerConnectionRef.current) {
//             await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(data.answer));
//           }
//         });

//         socket.on('user-connected', () => {
//           if (isCallInitiator && peerConnectionRef.current) {
//             createOffer();
//           }
//         });
//       }

//     } catch (error) {
//       console.error('WebRTC setup error:', error);
//       setCallStatus('error');
//     }
//   };

//   const createOffer = async (): Promise<void> => {
//     try {
//       if (!peerConnectionRef.current || !roomId || !socket) return;

//       const offer = await peerConnectionRef.current.createOffer();
//       await peerConnectionRef.current.setLocalDescription(offer);

//       socket.emit('offer', {
//         roomId,
//         offer: offer
//       });
//     } catch (error) {
//       console.error('Error creating offer:', error);
//     }
//   };

//   const toggleMute = (): void => {
//     setIsMuted(!isMuted);
//     console.log('Mute toggled:', !isMuted);
//   };

//   const toggleVideo = (): void => {
//     setIsVideoOn(!isVideoOn);
//     console.log('Video toggled:', !isVideoOn);
//   };

//   const switchCamera = (): void => {
//     setCameraType(cameraType === 'front' ? 'back' : 'front');
//   };

//   const endCall = (): void => {
//     if (roomId && socket && isCallInitiator) {
//       socket.emit('end-video-call', { roomId });
//     }
//     cleanupCall();
//     onClose();
//   };

//   const cleanupCall = (): void => {
//     if (peerConnectionRef.current) {
//       peerConnectionRef.current.close();
//       peerConnectionRef.current = null;
//     }

//     if (socket) {
//       socket.off('offer');
//       socket.off('answer');
//       socket.off('user-connected');
//     }

//     setCallStatus('connecting');
//   };

//   const getStatusMessage = (): string => {
//     switch (callStatus) {
//       case 'connecting':
//         return 'Connecting...';
//       case 'waiting':
//         return 'Waiting for someone to join...';
//       case 'connected':
//         return 'Connected';
//       case 'ended':
//         return 'Call ended';
//       case 'error':
//         return 'Connection error';
//       default:
//         return 'Connecting...';
//     }
//   };

//   if (!visible) return null;

//   return (
//     <Modal
//       visible={visible}
//       animationType="slide"
//       presentationStyle="fullScreen"
//       statusBarTranslucent={true}
//     >
//       <View style={styles.container}>
//         {/* Status Bar */}
//         <View style={styles.statusBar}>
//           <Text style={styles.statusText}>{getStatusMessage()}</Text>
//         </View>

//         {/* Video Areas */}
//         <View style={styles.videoContainer}>
//           {/* Remote Video Placeholder */}
//           <View style={styles.remoteVideo}>
//             <Text style={styles.placeholderText}>
//               {callStatus === 'waiting'
//                 ? 'Waiting for someone to join...'
//                 : callStatus === 'connected'
//                 ? 'Video call connected - Remote video would appear here'
//                 : getStatusMessage()}
//             </Text>
//           </View>

//           {/* Local Video Preview */}
//           {isVideoOn && (
//             <View style={styles.localVideoContainer}>
//               <View style={styles.localVideo}>
//                 <Text style={styles.localVideoText}>
//                   Your Camera {cameraType === 'front' ? '(Front)' : '(Back)'}
//                 </Text>
//               </View>
//             </View>
//           )}
//         </View>

//         {/* Call Controls */}
//         <View style={styles.controlsContainer}>
//           <TouchableOpacity style={styles.controlButton} onPress={toggleMute}>
//             <MaterialIcons
//               name={isMuted ? "mic-off" : "mic"}
//               size={28}
//               color="white"
//             />
//             <Text style={styles.controlText}>{isMuted ? 'Unmute' : 'Mute'}</Text>
//           </TouchableOpacity>

//           <TouchableOpacity style={styles.controlButton} onPress={toggleVideo}>
//             <FontAwesome
//               name="video-camera"
//               size={24}
//               color={isVideoOn ? "white" : "#FF3B30"}
//             />
//             <Text style={styles.controlText}>{isVideoOn ? 'Video Off' : 'Video On'}</Text>
//           </TouchableOpacity>

//           <TouchableOpacity style={styles.controlButton} onPress={switchCamera}>
//             <MaterialIcons name="switch-camera" size={28} color="white" />
//             <Text style={styles.controlText}>Switch</Text>
//           </TouchableOpacity>

//           <TouchableOpacity
//             style={[styles.controlButton, styles.endCallButton]}
//             onPress={endCall}
//           >
//             <MaterialIcons name="call-end" size={28} color="white" />
//             <Text style={styles.controlText}>End</Text>
//           </TouchableOpacity>
//         </View>
//       </View>
//     </Modal>
//   );
// };

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: 'black',
//   },
//   statusBar: {
//     paddingTop: Platform.OS === 'ios' ? 60 : 40,
//     paddingBottom: 20,
//     alignItems: 'center',
//     backgroundColor: 'rgba(0,0,0,0.7)',
//   },
//   statusText: {
//     color: 'white',
//     fontSize: 16,
//     fontWeight: '600',
//   },
//   videoContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   remoteVideo: {
//     width: '100%',
//     height: '70%',
//     backgroundColor: '#1c1c1e',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   localVideoContainer: {
//     position: 'absolute',
//     top: 100,
//     right: 20,
//     width: 120,
//     height: 160,
//     borderRadius: 12,
//     overflow: 'hidden',
//     borderWidth: 2,
//     borderColor: 'white',
//   },
//   localVideo: {
//     width: '100%',
//     height: '100%',
//     backgroundColor: '#333',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   localVideoText: {
//     color: 'white',
//     fontSize: 12,
//     textAlign: 'center',
//   },
//   placeholderText: {
//     color: 'white',
//     fontSize: 16,
//     textAlign: 'center',
//     paddingHorizontal: 20,
//   },
//   controlsContainer: {
//     flexDirection: 'row',
//     justifyContent: 'space-around',
//     alignItems: 'center',
//     paddingVertical: 30,
//     paddingHorizontal: 20,
//     backgroundColor: 'rgba(0,0,0,0.7)',
//   },
//   controlButton: {
//     alignItems: 'center',
//     padding: 15,
//   },
//   endCallButton: {
//     backgroundColor: '#FF3B30',
//     borderRadius: 30,
//     padding: 15,
//   },
//   controlText: {
//     color: 'white',
//     fontSize: 12,
//     marginTop: 8,
//     fontWeight: '500',
//   },
// });

// export default VideoCall;
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  Dimensions,
  Platform,
} from "react-native";
import { MaterialIcons, FontAwesome } from "@expo/vector-icons";
import { Socket } from "socket.io-client";

const { width, height } = Dimensions.get("window");

interface VideoCallProps {
  visible: boolean;
  onClose: () => void;
  momentId: string | null;
  isCallInitiator: boolean;
  roomId: string | null;
  socket: Socket | null;
}

type CallStatus = "connecting" | "waiting" | "connected" | "ended" | "error";

const VideoCall: React.FC<VideoCallProps> = ({
  visible,
  onClose,
  momentId,
  isCallInitiator,
  roomId,
  socket,
}) => {
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isVideoOn, setIsVideoOn] = useState<boolean>(true);
  const [callStatus, setCallStatus] = useState<CallStatus>("connecting");
  const [callDuration, setCallDuration] = useState<number>(0);
  const [remoteUserJoined, setRemoteUserJoined] = useState<boolean>(false);

  useEffect(() => {
    let interval: NodeJS.Timeout | any;

    if (visible) {
      initializeCall();

      // Simulate call duration timer
      interval = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      setCallDuration(0);
      setRemoteUserJoined(false);
    }

    return () => {
      if (interval) clearInterval(interval);
      cleanupCall();
    };
  }, [visible]);

  const initializeCall = async (): Promise<void> => {
    try {
      setCallStatus("connecting");

      if (!roomId || !socket) {
        Alert.alert("Error", "Unable to start video call");
        onClose();
        return;
      }

      // Join the video call room
      socket.emit("join-video-call", {
        roomId,
        userId: "anonymous",
      });

      // Set up socket listeners for call events
      setupSocketListeners();

      // Simulate connection process
      setTimeout(() => {
        if (isCallInitiator) {
          setCallStatus("waiting");
          Alert.alert(
            "Call Started",
            "Waiting for someone to join your video call...",
            [{ text: "OK" }]
          );

          // Simulate someone joining after 3-8 seconds
          const joinTime = 3000 + Math.random() * 5000;
          setTimeout(() => {
            if (callStatus === "waiting") {
              setRemoteUserJoined(true);
              setCallStatus("connected");
              Alert.alert(
                "User Joined",
                "Someone has joined your video call!",
                [{ text: "OK" }]
              );
            }
          }, joinTime);
        } else {
          setCallStatus("connected");
          setRemoteUserJoined(true);
          Alert.alert("Call Joined", "You've joined the video call!", [
            { text: "OK" },
          ]);
        }
      }, 1500);
    } catch (error) {
      console.error("Error initializing call:", error);
      setCallStatus("error");
      Alert.alert("Error", "Failed to start video call");
    }
  };

  const setupSocketListeners = (): void => {
    if (!socket) return;

    socket.on(
      "user-connected",
      (data: { userId: string; socketId: string }) => {
        console.log("User connected to call:", data);
        if (!isCallInitiator) {
          setRemoteUserJoined(true);
          setCallStatus("connected");
        }
      }
    );

    socket.on(
      "user-disconnected",
      (data: { userId: string; socketId: string }) => {
        console.log("User disconnected from call:", data);
        setCallStatus("ended");
        Alert.alert("Call Ended", "The other person has left the call");
      }
    );

    socket.on("call-ended", () => {
      console.log("Call ended by other participant");
      setCallStatus("ended");
      Alert.alert("Call Ended", "The video call has been ended");
    });
  };

  const toggleMute = (): void => {
    setIsMuted(!isMuted);
    Alert.alert(
      isMuted ? "Microphone On" : "Microphone Off",
      `Audio ${isMuted ? "unmuted" : "muted"}`,
      [{ text: "OK" }]
    );
  };

  const toggleVideo = (): void => {
    setIsVideoOn(!isVideoOn);
    Alert.alert(
      isVideoOn ? "Video Off" : "Video On",
      `Video ${isVideoOn ? "disabled" : "enabled"}`,
      [{ text: "OK" }]
    );
  };

  const switchCamera = (): void => {
    Alert.alert("Camera Switched", "Camera view switched", [{ text: "OK" }]);
  };

  const endCall = (): void => {
    if (roomId && socket && isCallInitiator) {
      socket.emit("end-video-call", { roomId });
    }

    Alert.alert(
      "Call Ended",
      `Call duration: ${formatDuration(callDuration)}`,
      [{ text: "OK", onPress: onClose }]
    );

    cleanupCall();
  };

  const cleanupCall = (): void => {
    if (socket) {
      socket.off("user-connected");
      socket.off("user-disconnected");
      socket.off("call-ended");
    }
    setCallStatus("connecting");
    setRemoteUserJoined(false);
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getStatusMessage = (): string => {
    switch (callStatus) {
      case "connecting":
        return "Connecting...";
      case "waiting":
        return "Waiting for someone to join...";
      case "connected":
        return `Connected - ${formatDuration(callDuration)}`;
      case "ended":
        return "Call ended";
      case "error":
        return "Connection error";
      default:
        return "Connecting...";
    }
  };

  const getCallTitle = (): string => {
    if (isCallInitiator) {
      return "Your Video Call";
    } else {
      return "Support Video Call";
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent={true}
      onRequestClose={endCall}
    >
      <View style={styles.container}>
        {/* Status Bar */}
        <View style={styles.statusBar}>
          <Text style={styles.callTitle}>{getCallTitle()}</Text>
          <Text style={styles.statusText}>{getStatusMessage()}</Text>
        </View>

        {/* Video Areas */}
        <View style={styles.videoContainer}>
          {/* Remote Video Stream */}
          <View style={styles.remoteVideo}>
            {callStatus === "connected" && remoteUserJoined ? (
              <View style={styles.remoteVideoContent}>
                <View style={styles.userAvatar}>
                  <Text style={styles.avatarText}>👤</Text>
                </View>
                <Text style={styles.remoteVideoText}>
                  {isCallInitiator ? "Supporter" : "Moment Creator"}
                </Text>
                <Text style={styles.connectionStatus}>● Live</Text>
                <Text style={styles.helpText}>
                  {isCallInitiator
                    ? "You are receiving support via video call"
                    : "You are providing support via video call"}
                </Text>
              </View>
            ) : (
              <View style={styles.remoteVideoContent}>
                <View style={styles.userAvatar}>
                  <Text style={styles.avatarText}>👤</Text>
                </View>
                <Text style={styles.placeholderText}>
                  {callStatus === "waiting"
                    ? "Waiting for someone to join..."
                    : getStatusMessage()}
                </Text>
                {callStatus === "waiting" && (
                  <Text style={styles.helpText}>
                    Share this moment with others to get support
                  </Text>
                )}
              </View>
            )}
          </View>

          {/* Local Video Preview */}
          {isVideoOn && (
            <View style={styles.localVideoContainer}>
              <View style={styles.localVideo}>
                <View style={styles.userAvatarSmall}>
                  <Text style={styles.avatarText}>👤</Text>
                </View>
                <Text style={styles.localVideoText}>You</Text>
                <View style={styles.statusIndicator}>
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: isMuted ? "#FF3B30" : "#4CAF50" },
                    ]}
                  />
                  <Text style={styles.statusIndicatorText}>
                    {isMuted ? "Muted" : "Audio On"}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Call Controls */}
        <View style={styles.controlsContainer}>
          <TouchableOpacity
            style={[
              styles.controlButton,
              isMuted && styles.controlButtonActive,
            ]}
            onPress={toggleMute}
          >
            <MaterialIcons
              name={isMuted ? "mic-off" : "mic"}
              size={28}
              color={isMuted ? "#FF3B30" : "white"}
            />
            <Text
              style={[styles.controlText, isMuted && styles.controlTextActive]}
            >
              {isMuted ? "Unmute" : "Mute"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.controlButton,
              !isVideoOn && styles.controlButtonActive,
            ]}
            onPress={toggleVideo}
          >
            <FontAwesome
              name="video-camera"
              size={24}
              color={isVideoOn ? "white" : "#FF3B30"}
            />
            <Text
              style={[
                styles.controlText,
                !isVideoOn && styles.controlTextActive,
              ]}
            >
              {isVideoOn ? "Video Off" : "Video On"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.controlButton} onPress={switchCamera}>
            <MaterialIcons name="switch-camera" size={28} color="white" />
            <Text style={styles.controlText}>Switch</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.controlButton, styles.endCallButton]}
            onPress={endCall}
          >
            <MaterialIcons name="call-end" size={28} color="white" />
            <Text style={styles.controlText}>End</Text>
          </TouchableOpacity>
        </View>

        {/* Call Tips */}
        <View style={styles.tipsContainer}>
          <Text style={styles.tipsText}>
            💡 Tip:{" "}
            {isCallInitiator
              ? "Describe what support you need to the helper"
              : "Offer encouragement and ask how you can help"}
          </Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
  },
  statusBar: {
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    paddingBottom: 20,
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.8)",
  },
  callTitle: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
  },
  statusText: {
    color: "#4CAF50",
    fontSize: 16,
    fontWeight: "600",
  },
  videoContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  remoteVideo: {
    width: "100%",
    height: "65%",
    backgroundColor: "#1c1c1e",
    justifyContent: "center",
    alignItems: "center",
  },
  remoteVideoContent: {
    alignItems: "center",
    padding: 20,
  },
  userAvatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    borderWidth: 3,
    borderColor: "#4CAF50",
  },
  userAvatarSmall: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  avatarText: {
    fontSize: 36,
  },
  remoteVideoText: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 8,
  },
  connectionStatus: {
    color: "#4CAF50",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  helpText: {
    color: "#CCCCCC",
    fontSize: 14,
    textAlign: "center",
    marginTop: 10,
    paddingHorizontal: 20,
  },
  localVideoContainer: {
    position: "absolute",
    top: 80,
    right: 20,
    width: 140,
    height: 180,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "white",
    backgroundColor: "#2a2a2a",
  },
  localVideo: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    padding: 10,
  },
  localVideoText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  statusIndicator: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusIndicatorText: {
    color: "white",
    fontSize: 10,
  },
  placeholderText: {
    color: "white",
    fontSize: 16,
    textAlign: "center",
    marginTop: 10,
  },
  controlsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingVertical: 25,
    paddingHorizontal: 20,
    backgroundColor: "rgba(0,0,0,0.8)",
  },
  controlButton: {
    alignItems: "center",
    padding: 12,
    borderRadius: 8,
  },
  controlButtonActive: {
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  endCallButton: {
    backgroundColor: "#FF3B30",
    borderRadius: 30,
    padding: 15,
  },
  controlText: {
    color: "white",
    fontSize: 12,
    marginTop: 6,
    fontWeight: "500",
  },
  controlTextActive: {
    color: "#FF3B30",
  },
  tipsContainer: {
    padding: 15,
    backgroundColor: "rgba(255,193,7,0.1)",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,193,7,0.3)",
  },
  tipsText: {
    color: "#FFC107",
    fontSize: 14,
    textAlign: "center",
    fontWeight: "500",
  },
});

export default VideoCall;
