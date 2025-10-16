// import React, { useState, useEffect, useRef } from "react";
// import {
//   View,
//   Text,
//   Button,
//   TextInput,
//   TouchableOpacity,
//   FlatList,
//   Modal,
//   ScrollView,
//   StyleSheet,
//   Alert,
//   RefreshControl,
// } from "react-native";
// import axios from "axios";
// import io from "socket.io-client";

// export const API_BASE_URL = "http://192.168.1.37:5000/api";
// export const IO_BASE_URL = "http://192.168.1.37:5000";

// type Moment = {
//   id: string;
//   description: string;
//   duration: number;
//   expiresAt: string;
//   createdAt: string;
// };

// type Interaction = {
//   id: string;
//   type: "text" | "audio" | "gift";
//   content: string;
//   createdAt: string;
//   momentId: string;
//   interaction: any;
// };

// type Screen = "home" | "create" | "view";

// const DURATION_OPTIONS = [15, 30, 60, 120];

// export default function Index() {
//   const [screen, setScreen] = useState<Screen>("home");
//   const [moments, setMoments] = useState<Moment[]>([]);
//   const [selectedMoment, setSelectedMoment] = useState<Moment | null>(null);
//   const [description, setDescription] = useState<string>("");
//   const [duration, setDuration] = useState<number>(30);
//   const [interactions, setInteractions] = useState<Interaction[]>([]);
//   const [textMessage, setTextMessage] = useState<string>("");
//   const [cameraVisible, setCameraVisible] = useState<boolean>(false);
//   const [loadingInteractions, setLoadingInteractions] =
//     useState<boolean>(false);
//   const [refreshing, setRefreshing] = useState<boolean>(false);
//   const socketRef = useRef<any>(null);

//   useEffect(() => {
//     socketRef.current = io(IO_BASE_URL);

//     socketRef.current.on("newMoment", (moment: Moment) => {
//       console.log("New moment received via socket:", moment);
//       setMoments((prev) => [moment, ...prev]);
//     });

//     socketRef.current.on("momentExpired", (momentId: string) => {
//       console.log("Moment expired:", momentId);
//       setMoments((prev) => prev.filter((m) => m.id !== momentId));
//       if (selectedMoment && selectedMoment.id === momentId) {
//         setScreen("home");
//         Alert.alert("Moment Expired", "This moment has ended.");
//       }
//     });

//     socketRef.current.on("newInteraction", (interaction: Interaction) => {
//       console.log("New interaction received:", interaction);
//       // Only add to interactions if we're viewing the moment this interaction belongs to
//       if (selectedMoment && selectedMoment.id === interaction.momentId) {
//         console.log("Adding interaction to UI:", interaction);
//         setInteractions((prev) => [...prev, interaction]);
//       }
//     });

//     loadActiveMoments();

//     return () => {
//       if (socketRef.current) socketRef.current.disconnect();
//     };
//   }, [selectedMoment]);

//   const loadActiveMoments = async () => {
//     try {
//       console.log("Loading active moments...");
//       const response = await axios.get<Moment[]>(`${API_BASE_URL}/moments`);
//       setMoments(response.data);
//       console.log("Moments loaded:", response.data.length);
//     } catch (error) {
//       console.error("Error loading moments:", error);
//       Alert.alert("Error", "Failed to load moments");
//     }
//   };

//   const onRefresh = async () => {
//     setRefreshing(true);
//     await loadActiveMoments();
//     setRefreshing(false);
//   };

//   const loadMomentInteractions = async (momentId: string) => {
//     setLoadingInteractions(true);
//     try {
//       console.log("Loading interactions for moment:", momentId);
//       const response = await axios.get<Interaction[]>(
//         `${API_BASE_URL}/moments/${momentId}/interactions`
//       );
//       setInteractions(response.data);
//       console.log("Interactions loaded:", response.data.length);
//     } catch (error) {
//       console.error("Error loading interactions:", error);
//       setInteractions([]);
//     } finally {
//       setLoadingInteractions(false);
//     }
//   };

//   const createMoment = async () => {
//     if (!description.trim()) {
//       Alert.alert("Error", "Please enter a description for your moment");
//       return;
//     }
//     try {
//       console.log("Creating moment...");
//       const response = await axios.post<Moment>(`${API_BASE_URL}/moments`, {
//         description: description.trim(),
//         duration,
//       });

//       console.log("Moment created:", response.data);

//       setMoments((prev) => [response.data, ...prev]);
//       // setSelectedMoment(response.data);
//       setScreen("home");

//       socketRef.current?.emit("joinMoment", response.data.id);
//       await loadMomentInteractions(response.data.id);
//       setDescription("");
//     } catch (error) {
//       console.error("Error creating moment:", error);
//       Alert.alert("Error", "Failed to create moment");
//     }
//   };

//   const joinMoment = async (moment: Moment) => {
//     console.log("Joining moment:", moment.id);
//     setSelectedMoment(moment);
//     setScreen("view");
//     setInteractions([]); // Clear previous interactions
//     socketRef.current?.emit("joinMoment", moment.id);
//     await loadMomentInteractions(moment.id);
//   };

//   const sendTextSupport = async () => {
//     if (!textMessage.trim() || !selectedMoment) return;
//     try {
//       console.log("Sending text support...");
//       const response = await axios.post<Interaction>(
//         `${API_BASE_URL}/moments/${selectedMoment.id}/interact`,
//         {
//           type: "text",
//           content: textMessage.trim(),
//         }
//       );

//       // Immediately add the new interaction to the UI
//       setInteractions((prev) => [...prev, response.data.interaction]);
//       setTextMessage("");
//     } catch (error) {
//       console.error("Error sending text support:", error);
//       Alert.alert("Error", "Failed to send message");
//     }
//   };

//   const sendAudioCheer = async () => {
//     if (!selectedMoment) return;
//     try {
//       console.log("Sending audio cheer...");
//       const response = await axios.post<Interaction>(
//         `${API_BASE_URL}/moments/${selectedMoment.id}/interact`,
//         {
//           type: "audio",
//           content: "cheer",
//         }
//       );
//       // Immediately add the new interaction to the UI
//       setInteractions((prev) => [...prev, response.data.interaction]);
//     } catch (error) {
//       console.error("Error sending audio cheer:", error);
//       Alert.alert("Error", "Failed to send cheer");
//     }
//   };

//   const sendGift = async (giftType: string) => {
//     if (!selectedMoment) return;
//     try {
//       console.log("Sending gift:", giftType);
//       const response = await axios.post<Interaction>(
//         `${API_BASE_URL}/moments/${selectedMoment.id}/interact`,
//         {
//           type: "gift",
//           content: giftType,
//         }
//       );
//       // Immediately add the new interaction to the UI
//       setInteractions((prev) => [...prev, response.data.interaction]);
//     } catch (error) {
//       console.error("Error sending gift:", error);
//       Alert.alert("Error", "Failed to send gift");
//     }
//   };

//   const formatTimeLeft = (expiresAt: string) => {
//     const now = new Date();
//     const expires = new Date(expiresAt);
//     const diffMs = expires.getTime() - now.getTime();
//     const diffMins = Math.round(diffMs / 60000);
//     return `${Math.max(0, diffMins)} min left`;
//   };

//   const formatTime = (dateString: string) => {
//     const date = new Date(dateString);
//     return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
//   };

//   const getInteractionIcon = (type: string) => {
//     switch (type) {
//       case "text":
//         return "💬";
//       case "audio":
//         return "🎉";
//       case "gift":
//         return "🎁";
//       default:
//         return "💬";
//     }
//   };

//   // Render Create Screen
//   if (screen === "create") {
//     return (
//       <View style={{ ...styles.container, paddingTop: 16 }}>
//         <View style={styles.header}>
//           <Text
//             style={{ ...styles.backButton, width: "33.33%" }}
//             onPress={() => setScreen("home")}
//           >
//             ←
//           </Text>
//           {/* <Text
//             style={{ ...styles.title, width: "33.33%", textWrap: "nowrap" }}
//           >
//             Create a Moment
//           </Text> */}
//           <Text style={{ ...styles.title, width: "33.33%" }}></Text>
//         </View>

//         <ScrollView style={styles.scrollContent}>
//           <Text style={styles.label}>What's happening right now?</Text>
//           <TextInput
//             style={styles.input}
//             placeholder="e.g., 'Big job interview', 'Need motivation'"
//             value={description}
//             onChangeText={setDescription}
//             multiline
//             numberOfLines={3}
//           />

//           <Text style={styles.label}>
//             How long should this moment be active?
//           </Text>
//           <View style={styles.durationOptions}>
//             {DURATION_OPTIONS.map((mins) => (
//               <TouchableOpacity
//                 key={`duration-${mins}`}
//                 style={[
//                   styles.durationButton,
//                   duration === mins && styles.durationButtonSelected,
//                 ]}
//                 onPress={() => setDuration(mins)}
//               >
//                 <Text
//                   style={
//                     duration === mins
//                       ? styles.durationTextSelected
//                       : styles.durationText
//                   }
//                 >
//                   {mins} min
//                 </Text>
//               </TouchableOpacity>
//             ))}
//           </View>

//           <Button title="Start Moment" onPress={createMoment} />
//         </ScrollView>
//       </View>
//     );
//   }

//   // Render View Screen
//   if (screen === "view" && selectedMoment) {
//     const renderInteraction = ({ item }: { item: Interaction | any }) => {
//       return (
//         <View style={styles.interaction}>
//           <Text style={styles.interactionHeader}>
//             {getInteractionIcon(item.type)}
//             {item.type === "text"
//               ? " Message"
//               : item.type === "audio"
//               ? " Cheer"
//               : " Gift"}
//             {" • "}
//             {formatTime(item.timestamp)}
//           </Text>
//           <Text style={styles.interactionContent}>{item.content}</Text>
//         </View>
//       );
//     };

//     return (
//       <View style={styles.container}>
//         <View style={styles.header}>
//           <Text style={styles.backButton} onPress={() => setScreen("home")}>
//             ←
//           </Text>
//           {/* <Text style={styles.title}>Moment</Text> */}
//           <Text>{formatTimeLeft(selectedMoment.expiresAt)}</Text>
//         </View>

//         <View style={styles.momentView}>
//           <Text style={styles.title}>{selectedMoment.description}</Text>
//           <Text style={styles.sectionTitle}>
//             Support Messages ({interactions.length})
//           </Text>

//           {loadingInteractions ? (
//             <Text style={styles.loadingText}>Loading messages...</Text>
//           ) : interactions.length === 0 ? (
//             <Text style={styles.emptyText}>
//               No messages yet. Be the first to send support!
//             </Text>
//           ) : (
//             <FlatList
//               data={interactions}
//               keyExtractor={(_, index) => `interaction-${index}`}
//               style={styles.interactionsList}
//               renderItem={renderInteraction}
//               inverted={false}
//             />
//           )}

//           <View style={styles.interactionButtons}>
//             <TouchableOpacity
//               key="cheer-button"
//               style={styles.interactionButton}
//               onPress={sendAudioCheer}
//             >
//               <Text style={styles.interactionButtonText}>🎉 Cheer</Text>
//             </TouchableOpacity>
//             <TouchableOpacity
//               key="camera-button"
//               style={styles.interactionButton}
//               onPress={() => setCameraVisible(true)}
//             >
//               <Text style={styles.interactionButtonText}>📹 Pep Talk</Text>
//             </TouchableOpacity>
//             <TouchableOpacity
//               key="coffee-button"
//               style={styles.interactionButton}
//               onPress={() => sendGift("virtual coffee")}
//             >
//               <Text style={styles.interactionButtonText}>☕ Coffee</Text>
//             </TouchableOpacity>
//             <TouchableOpacity
//               key="luck-button"
//               style={styles.interactionButton}
//               onPress={() => sendGift("lucky charm")}
//             >
//               <Text style={styles.interactionButtonText}>🍀 Luck</Text>
//             </TouchableOpacity>
//           </View>

//           <View style={styles.textInputContainer}>
//             <TextInput
//               style={styles.textInput}
//               placeholder="Send encouragement..."
//               value={textMessage}
//               onChangeText={setTextMessage}
//               onSubmitEditing={sendTextSupport}
//             />
//             <TouchableOpacity
//               style={styles.sendButton}
//               onPress={sendTextSupport}
//             >
//               <Text style={styles.sendButtonText}>Send</Text>
//             </TouchableOpacity>
//           </View>
//         </View>

//         <Modal
//           transparent={true}
//           visible={cameraVisible}
//           onRequestClose={() => setCameraVisible(false)}
//         >
//           <View style={styles.modalOverlay}>
//             <View style={styles.modalContent}>
//               <Text style={styles.modalTitle}>Camera Feature</Text>
//               <Text style={{ marginBottom: 12 }}>
//                 Camera feature placeholder
//               </Text>
//               <Button
//                 title="End Call"
//                 onPress={() => setCameraVisible(false)}
//               />
//             </View>
//           </View>
//         </Modal>
//       </View>
//     );
//   }

//   // Render Home Screen
//   const renderMomentCard = ({ item }: { item: Moment }) => (
//     <TouchableOpacity
//       style={styles.momentCard}
//       onPress={() => joinMoment(item)}
//     >
//       <Text style={styles.momentCardDescription}>{item.description}</Text>
//       <Text style={styles.momentCardTime}>
//         {formatTimeLeft(item.expiresAt)}
//       </Text>
//     </TouchableOpacity>
//   );

//   return (
//     <View style={{ ...styles.container, paddingTop: 16 }}>
//       <TouchableOpacity
//         style={styles.createButton}
//         onPress={() => setScreen("create")}
//       >
//         <Text style={styles.createButtonText}>+ Create a Moment</Text>
//       </TouchableOpacity>

//       <View style={styles.header}>
//         {/* <Text style={styles.title}></Text> */}
//         <Text style={styles.sectionTitle}>Active Moments Needing Support</Text>
//         <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
//           <Text style={styles.refreshButtonText}>⟳</Text>
//         </TouchableOpacity>
//       </View>

//       {moments.length === 0 ? (
//         <View style={styles.emptyState}>
//           <Text style={styles.emptyText}>No active moments right now.</Text>
//           <Text style={styles.emptySubText}>Be the first to create one!</Text>
//         </View>
//       ) : (
//         <FlatList
//           data={moments}
//           keyExtractor={(item) => `moment-${item.id}`}
//           style={styles.momentsList}
//           refreshControl={
//             <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
//           }
//           renderItem={renderMomentCard}
//         />
//       )}
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     padding: 16,
//     paddingTop: 0,
//     backgroundColor: "#fff",
//   },
//   scrollContent: {
//     flex: 1,
//   },
//   header: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     marginBottom: 16,
//   },
//   title: {
//     fontSize: 24,
//     fontWeight: "bold",
//   },
//   input: {
//     borderWidth: 1,
//     borderColor: "#ccc",
//     padding: 12,
//     marginVertical: 8,
//     borderRadius: 8,
//     fontSize: 16,
//   },
//   textInput: {
//     flex: 1,
//     borderWidth: 1,
//     borderColor: "#ccc",
//     padding: 12,
//     borderRadius: 8,
//     fontSize: 16,
//     marginRight: 8,
//   },
//   sectionTitle: {
//     fontSize: 18,
//     fontWeight: "600",
//     marginVertical: 12,
//   },
//   momentView: {
//     flex: 1,
//   },
//   momentDescription: {
//     fontSize: 18,
//     marginBottom: 16,
//     fontWeight: "500",
//   },
//   interactionsList: {
//     flex: 1,
//     maxHeight: 300,
//   },
//   interaction: {
//     marginBottom: 12,
//     padding: 12,
//     backgroundColor: "#f8f9fa",
//     borderRadius: 8,
//     borderLeftWidth: 4,
//     borderLeftColor: "#007AFF",
//   },
//   interactionHeader: {
//     fontSize: 14,
//     fontWeight: "600",
//     marginBottom: 4,
//     color: "#555",
//   },
//   interactionContent: {
//     fontSize: 16,
//   },
//   interactionButtons: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginVertical: 16,
//     flexWrap: "wrap",
//   },
//   interactionButton: {
//     backgroundColor: "#007AFF",
//     paddingVertical: 10,
//     paddingHorizontal: 16,
//     borderRadius: 8,
//     marginBottom: 8,
//     minWidth: "23%",
//   },
//   interactionButtonText: {
//     color: "#fff",
//     fontWeight: "600",
//     textAlign: "center",
//   },
//   durationOptions: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginVertical: 12,
//   },
//   durationButton: {
//     padding: 12,
//     margin: 4,
//     borderRadius: 8,
//     backgroundColor: "#f0f0f0",
//     flex: 1,
//     alignItems: "center",
//   },
//   durationButtonSelected: {
//     backgroundColor: "#007AFF",
//   },
//   durationText: {
//     fontSize: 14,
//   },
//   durationTextSelected: {
//     fontWeight: "bold",
//     color: "#fff",
//   },
//   textInputContainer: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginVertical: 16,
//   },
//   sendButton: {
//     backgroundColor: "#007AFF",
//     paddingVertical: 12,
//     paddingHorizontal: 20,
//     borderRadius: 8,
//   },
//   sendButtonText: {
//     color: "#fff",
//     fontWeight: "600",
//   },
//   modalOverlay: {
//     flex: 1,
//     justifyContent: "center",
//     alignItems: "center",
//     backgroundColor: "#000a",
//   },
//   modalContent: {
//     backgroundColor: "#fff",
//     padding: 24,
//     borderRadius: 12,
//     width: "80%",
//   },
//   modalTitle: {
//     fontSize: 18,
//     fontWeight: "600",
//     marginBottom: 8,
//   },
//   emptyState: {
//     alignItems: "center",
//     justifyContent: "center",
//     paddingVertical: 40,
//   },
//   emptyText: {
//     textAlign: "center",
//     fontSize: 16,
//     color: "#666",
//     marginBottom: 4,
//   },
//   emptySubText: {
//     textAlign: "center",
//     fontSize: 14,
//     color: "#999",
//   },
//   loadingText: {
//     textAlign: "center",
//     fontSize: 16,
//     color: "#666",
//     paddingVertical: 20,
//   },
//   momentCard: {
//     padding: 16,
//     backgroundColor: "#f8f9fa",
//     borderRadius: 8,
//     marginBottom: 12,
//     borderLeftWidth: 4,
//     borderLeftColor: "#007AFF",
//   },
//   momentCardDescription: {
//     fontSize: 16,
//     fontWeight: "500",
//     marginBottom: 4,
//   },
//   momentCardTime: {
//     fontSize: 14,
//     color: "#666",
//   },
//   momentsList: {
//     flex: 1,
//   },
//   label: {
//     fontSize: 16,
//     fontWeight: "500",
//     marginTop: 8,
//     marginBottom: 4,
//   },
//   createButton: {
//     backgroundColor: "#007AFF",
//     padding: 16,
//     borderRadius: 8,
//     alignItems: "center",
//     marginBottom: 16,
//   },
//   createButtonText: {
//     color: "#fff",
//     fontSize: 16,
//     fontWeight: "600",
//   },
//   refreshButton: {
//     padding: 8,
//   },
//   refreshButtonText: {
//     fontSize: 18,
//     fontWeight: "bold",
//   },
//   backButton: {
//     fontSize: 28,
//     fontWeight: "bold",
//   },
// });

import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Button,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Alert,
  RefreshControl,
  SafeAreaView,
} from "react-native";
import axios from "axios";
import io, { Socket } from "socket.io-client";
import VideoCall from "../components/VideoCall";

export const API_BASE_URL = "http://192.168.1.37:5000/api";
export const IO_BASE_URL = "http://192.168.1.37:5000";

type Moment = {
  id: string;
  description: string;
  duration: number;
  expiresAt: string;
  createdAt: string;
};

type Interaction = {
  id: string;
  type: "text" | "audio" | "gift" | "video";
  content: string;
  createdAt: string;
  momentId: string;
  interaction: any;
};

type Screen = "home" | "create" | "view";

type VideoCallState = {
  visible: boolean;
  momentId: string | null;
  isInitiator: boolean;
  roomId: string | null;
};

const DURATION_OPTIONS = [15, 30, 60, 120];

export default function Index() {
  const [screen, setScreen] = useState<Screen>("home");
  const [moments, setMoments] = useState<Moment[]>([]);
  const [selectedMoment, setSelectedMoment] = useState<Moment | null>(null);
  const [description, setDescription] = useState<string>("");
  const [duration, setDuration] = useState<number>(30);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [textMessage, setTextMessage] = useState<string>("");
  const [loadingInteractions, setLoadingInteractions] =
    useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [videoCall, setVideoCall] = useState<VideoCallState>({
    visible: false,
    momentId: null,
    isInitiator: false,
    roomId: null,
  });

  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    socketRef.current = io(IO_BASE_URL);

    socketRef.current.on("newMoment", (moment: Moment) => {
      console.log("New moment received via socket:", moment);
      setMoments((prev) => [moment, ...prev]);
    });

    socketRef.current.on("momentExpired", (momentId: string) => {
      console.log("Moment expired:", momentId);
      setMoments((prev) => prev.filter((m) => m.id !== momentId));
      if (selectedMoment && selectedMoment.id === momentId) {
        setScreen("home");
        Alert.alert("Moment Expired", "This moment has ended.");
      }
    });

    socketRef.current.on("newInteraction", (interaction: Interaction) => {
      console.log("New interaction received:", interaction);
      if (selectedMoment && selectedMoment.id === interaction.momentId) {
        console.log("Adding interaction to UI:", interaction);
        setInteractions((prev) => [...prev, interaction.interaction]);
      }
    });

    // Video call socket events
    socketRef.current.on(
      "user-connected",
      (data: { userId: string; socketId: string }) => {
        console.log("User connected to video call:", data);
      }
    );

    socketRef.current.on(
      "user-disconnected",
      (data: { userId: string; socketId: string }) => {
        console.log("User disconnected from video call:", data);
        Alert.alert("Call Ended", "The other person has left the call");
        setVideoCall((prev) => ({ ...prev, visible: false }));
      }
    );

    socketRef.current.on("call-ended", () => {
      console.log("Call ended by other participant");
      Alert.alert("Call Ended", "The video call has been ended");
      setVideoCall((prev) => ({ ...prev, visible: false }));
    });

    loadActiveMoments();

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [selectedMoment]);

  const loadActiveMoments = async (): Promise<void> => {
    try {
      console.log("Loading active moments...");
      const response = await axios.get<Moment[]>(`${API_BASE_URL}/moments`);
      setMoments(response.data);
      console.log("Moments loaded:", response.data.length);
    } catch (error) {
      console.error("Error loading moments:", error);
      Alert.alert("Error", "Failed to load moments");
    }
  };

  const onRefresh = async (): Promise<void> => {
    setRefreshing(true);
    await loadActiveMoments();
    setRefreshing(false);
  };

  const loadMomentInteractions = async (momentId: string): Promise<void> => {
    setLoadingInteractions(true);
    try {
      console.log("Loading interactions for moment:", momentId);
      const response = await axios.get<Interaction[]>(
        `${API_BASE_URL}/moments/${momentId}/interactions`
      );
      setInteractions(response.data);
      console.log("Interactions loaded:", response.data.length);
    } catch (error) {
      console.error("Error loading interactions:", error);
      setInteractions([]);
    } finally {
      setLoadingInteractions(false);
    }
  };

  const createMoment = async (): Promise<void> => {
    if (!description.trim()) {
      Alert.alert("Error", "Please enter a description for your moment");
      return;
    }
    try {
      console.log("Creating moment...");
      const response = await axios.post<Moment>(`${API_BASE_URL}/moments`, {
        description: description.trim(),
        duration,
      });

      console.log("Moment created:", response.data);

      // setMoments((prev) => [response.data, ...prev]);
      setScreen("home");
      setDescription("");
    } catch (error) {
      console.error("Error creating moment:", error);
      Alert.alert("Error", "Failed to create moment");
    }
  };

  const joinMoment = async (moment: Moment): Promise<void> => {
    console.log("Joining moment:", moment.id);
    setSelectedMoment(moment);
    setScreen("view");
    setInteractions([]);
    socketRef.current?.emit("joinMoment", moment.id);
    await loadMomentInteractions(moment.id);
  };

  const sendTextSupport = async (): Promise<void> => {
    if (!textMessage.trim() || !selectedMoment) return;
    try {
      console.log("Sending text support...");
      const response = await axios.post(
        `${API_BASE_URL}/moments/${selectedMoment.id}/interact`,
        {
          type: "text",
          content: textMessage.trim(),
        }
      );

      // setInteractions((prev) => [...prev, response.data.interaction]);
      setTextMessage("");
    } catch (error) {
      console.error("Error sending text support:", error);
      Alert.alert("Error", "Failed to send message");
    }
  };

  const sendAudioCheer = async (): Promise<void> => {
    if (!selectedMoment) return;
    try {
      console.log("Sending audio cheer...");
      const response = await axios.post(
        `${API_BASE_URL}/moments/${selectedMoment.id}/interact`,
        {
          type: "audio",
          content: "cheer",
        }
      );
      console.log("Audio cheer response:", response.data);
      // setInteractions((prev) => [...prev, response.data.interaction]);
    } catch (error) {
      console.error("Error sending audio cheer:", error);
      Alert.alert("Error", "Failed to send cheer");
    }
  };

  const sendGift = async (giftType: string): Promise<void> => {
    if (!selectedMoment) return;
    try {
      console.log("Sending gift:", giftType);
      const response = await axios.post(
        `${API_BASE_URL}/moments/${selectedMoment.id}/interact`,
        {
          type: "gift",
          content: giftType,
        }
      );
      // setInteractions((prev) => [...prev, response.data.interaction]);
    } catch (error) {
      console.error("Error sending gift:", error);
      Alert.alert("Error", "Failed to send gift");
    }
  };

  const startVideoCall = async (): Promise<void> => {
    if (!selectedMoment) return;

    try {
      console.log("Starting video call for moment:", selectedMoment.id);

      // Create video call room
      const response = await axios.post(
        `${API_BASE_URL}/video-calls/create-room`,
        {
          momentId: selectedMoment.id,
          userId: "anonymous",
        }
      );

      const roomId = response.data.roomId;

      setVideoCall({
        visible: true,
        momentId: selectedMoment.id,
        isInitiator: true,
        roomId,
      });

      // Send video call interaction
      await axios.post(
        `${API_BASE_URL}/moments/${selectedMoment.id}/interact`,
        {
          type: "video",
          content: "video_call_started",
        }
      );
    } catch (error) {
      console.error("Error starting video call:", error);
      Alert.alert("Error", "Failed to start video call");
    }
  };

  const joinVideoCall = async (): Promise<void> => {
    if (!selectedMoment) return;

    try {
      console.log("Joining video call for moment:", selectedMoment.id);

      // Get active call for this moment
      const response = await axios.get(
        `${API_BASE_URL}/video-calls/moment/${selectedMoment.id}`
      );
      const room = response.data;

      setVideoCall({
        visible: true,
        momentId: selectedMoment.id,
        isInitiator: false,
        roomId: room.roomId,
      });

      // Send video call interaction
      await axios.post(
        `${API_BASE_URL}/moments/${selectedMoment.id}/interact`,
        {
          type: "video",
          content: "video_call_joined",
        }
      );
    } catch (error) {
      console.error("Error joining video call:", error);
      Alert.alert("Error", "No active video call for this moment");
    }
  };

  const closeVideoCall = (): void => {
    if (videoCall.roomId && videoCall.isInitiator) {
      // End the call if we're the initiator
      axios
        .post(`${API_BASE_URL}/video-calls/end-call/${videoCall.roomId}`)
        .catch((error) => console.error("Error ending call:", error));
    }

    setVideoCall({
      visible: false,
      momentId: null,
      isInitiator: false,
      roomId: null,
    });
  };

  const formatTimeLeft = (expiresAt: string): string => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diffMs = expires.getTime() - now.getTime();
    const diffMins = Math.round(diffMs / 60000);
    return `${Math.max(0, diffMins)} min left`;
  };

  const formatTime = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const getInteractionIcon = (type: string): string => {
    switch (type) {
      case "text":
        return "💬";
      case "audio":
        return "🎉";
      case "gift":
        return "🎁";
      case "video":
        return "📹";
      default:
        return "💬";
    }
  };

  // Render Create Screen
  if (screen === "create") {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setScreen("home")}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Create a Moment</Text>
        </View>

        <ScrollView style={styles.scrollContent}>
          <Text style={styles.label}>What's happening right now?</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 'Big job interview', 'Need motivation'"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />

          <Text style={styles.label}>
            How long should this moment be active?
          </Text>
          <View style={styles.durationOptions}>
            {DURATION_OPTIONS.map((mins) => (
              <TouchableOpacity
                key={`duration-${mins}`}
                style={[
                  styles.durationButton,
                  duration === mins && styles.durationButtonSelected,
                ]}
                onPress={() => setDuration(mins)}
              >
                <Text
                  style={
                    duration === mins
                      ? styles.durationTextSelected
                      : styles.durationText
                  }
                >
                  {mins} min
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={styles.createMomentBtn}
            onPress={createMoment}
          >
            <Text style={styles.createMomentBtnText}>Start Moment</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Render View Screen
  if (screen === "view" && selectedMoment) {
    const renderInteraction = ({ item }: { item: Interaction | any }) => {
      return (
        <View style={styles.interaction}>
          <Text style={styles.interactionHeader}>
            {getInteractionIcon(item.type)}
            {item.type === "text"
              ? " Message"
              : item.type === "audio"
              ? " Cheer"
              : item.type === "video"
              ? " Video Call"
              : " Gift"}
            {" • "}
            {formatTime(item.timestamp || item.createdAt)}
          </Text>
          <Text style={styles.interactionContent}>
            {item.type === "video"
              ? item.content === "video_call_started"
                ? "Video call started"
                : "Video call joined"
              : item.content}
          </Text>
        </View>
      );
    };

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setScreen("home")}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.timeLeft}>
            {formatTimeLeft(selectedMoment.expiresAt)}
          </Text>
        </View>

        <View style={styles.momentView}>
          <Text style={styles.momentDescription}>
            "{selectedMoment.description}"
          </Text>

          <Text style={styles.sectionTitle}>
            Support Messages ({interactions.length})
          </Text>

          {loadingInteractions ? (
            <Text style={styles.loadingText}>Loading messages...</Text>
          ) : interactions.length === 0 ? (
            <Text style={styles.emptyText}>
              No messages yet. Be the first to send support!
            </Text>
          ) : (
            <FlatList
              data={interactions}
              keyExtractor={(_, index) => `interaction-${index}`}
              style={styles.interactionsList}
              renderItem={renderInteraction}
            />
          )}

          <View style={styles.interactionButtons}>
            <TouchableOpacity
              style={styles.interactionButton}
              onPress={sendAudioCheer}
            >
              <Text style={styles.interactionButtonText}>🎉 Cheer</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.interactionButton}
              onPress={startVideoCall}
            >
              <Text style={styles.interactionButtonText}>📹 Start Call</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.interactionButton}
              onPress={joinVideoCall}
            >
              <Text style={styles.interactionButtonText}>📞 Join Call</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.interactionButton}
              onPress={() => sendGift("virtual coffee")}
            >
              <Text style={styles.interactionButtonText}>☕ Coffee</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.textInputContainer}>
            <TextInput
              style={styles.textInput}
              placeholder="Send encouragement..."
              value={textMessage}
              onChangeText={setTextMessage}
              onSubmitEditing={sendTextSupport}
            />
            <TouchableOpacity
              style={styles.sendButton}
              onPress={sendTextSupport}
            >
              <Text style={styles.sendButtonText}>Send</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Video Call Component */}
        <VideoCall
          visible={videoCall.visible}
          onClose={closeVideoCall}
          momentId={videoCall.momentId}
          isCallInitiator={videoCall.isInitiator}
          roomId={videoCall.roomId}
          socket={socketRef.current}
        />
      </SafeAreaView>
    );
  }

  // Render Home Screen
  const renderMomentCard = ({ item }: { item: Moment }) => (
    <TouchableOpacity
      style={styles.momentCard}
      onPress={() => joinMoment(item)}
    >
      <Text style={styles.momentCardDescription}>{item.description}</Text>
      <Text style={styles.momentCardTime}>
        {formatTimeLeft(item.expiresAt)}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity
        style={styles.createButton}
        onPress={() => setScreen("create")}
      >
        <Text style={styles.createButtonText}>+ Create a Moment</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <Text style={styles.sectionTitle}>Active Moments Needing Support</Text>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Text style={styles.refreshButtonText}>⟳</Text>
        </TouchableOpacity>
      </View>

      {moments.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No active moments right now.</Text>
          <Text style={styles.emptySubText}>Be the first to create one!</Text>
        </View>
      ) : (
        <FlatList
          data={moments}
          keyExtractor={(_, index) => `moment-${index}`}
          style={styles.momentsList}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          renderItem={renderMomentCard}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#fff",
  },
  scrollContent: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  backButton: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "600",
  },
  timeLeft: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 12,
    marginVertical: 8,
    borderRadius: 8,
    fontSize: 16,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginVertical: 12,
  },
  momentView: {
    flex: 1,
  },
  momentDescription: {
    fontSize: 20,
    marginBottom: 16,
    fontWeight: "500",
    textAlign: "center",
    fontStyle: "italic",
    color: "#333",
  },
  interactionsList: {
    flex: 1,
    maxHeight: 300,
  },
  interaction: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: "#f8f9fa",
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#007AFF",
  },
  interactionHeader: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
    color: "#555",
  },
  interactionContent: {
    fontSize: 16,
  },
  interactionButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 16,
    flexWrap: "wrap",
  },
  interactionButton: {
    backgroundColor: "#007AFF",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 8,
    minWidth: "23%",
    alignItems: "center",
  },
  interactionButtonText: {
    color: "#fff",
    fontWeight: "600",
    textAlign: "center",
    fontSize: 12,
  },
  durationOptions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 12,
  },
  durationButton: {
    padding: 12,
    margin: 4,
    borderRadius: 8,
    backgroundColor: "#f0f0f0",
    flex: 1,
    alignItems: "center",
  },
  durationButtonSelected: {
    backgroundColor: "#007AFF",
  },
  durationText: {
    fontSize: 14,
  },
  durationTextSelected: {
    fontWeight: "bold",
    color: "#fff",
  },
  textInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 16,
  },
  sendButton: {
    backgroundColor: "#007AFF",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  sendButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  emptyText: {
    textAlign: "center",
    fontSize: 16,
    color: "#666",
    marginBottom: 4,
  },
  emptySubText: {
    textAlign: "center",
    fontSize: 14,
    color: "#999",
  },
  loadingText: {
    textAlign: "center",
    fontSize: 16,
    color: "#666",
    paddingVertical: 20,
  },
  momentCard: {
    padding: 16,
    backgroundColor: "#f8f9fa",
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#007AFF",
  },
  momentCardDescription: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 4,
  },
  momentCardTime: {
    fontSize: 14,
    color: "#666",
  },
  momentsList: {
    flex: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: "500",
    marginTop: 8,
    marginBottom: 4,
  },
  createButton: {
    backgroundColor: "#007AFF",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 16,
  },
  createButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  createMomentBtn: {
    backgroundColor: "#007AFF",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginVertical: 16,
  },
  createMomentBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  refreshButton: {
    padding: 8,
  },
  refreshButtonText: {
    fontSize: 18,
    fontWeight: "bold",
  },
});
