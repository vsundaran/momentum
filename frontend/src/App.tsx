import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import io from "socket.io-client";
import "./App.css";

const API_BASE_URL = "http://localhost:5000/api";

// Type definitions
interface Moment {
  id: string;
  description: string;
  duration: number;
  expiresAt: string;
  createdAt: string;
}

interface Interaction {
  id: string;
  type: "text" | "audio" | "gift";
  content: string;
  createdAt: string;
  momentId: string;
}

type Screen = "home" | "create" | "view";

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [moments, setMoments] = useState<Moment[]>([]);
  const [selectedMoment, setSelectedMoment] = useState<Moment | null>(null);
  const [description, setDescription] = useState<string>("");
  const [duration, setDuration] = useState<number>(30);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [textMessage, setTextMessage] = useState<string>("");
  const [cameraVisible, setCameraVisible] = useState<boolean>(false);
  const [loadingInteractions, setLoadingInteractions] =
    useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const socketRef = useRef<any>(null);
  const interactionsEndRef = useRef<HTMLDivElement>(null);

  const [togglesInteractions, setTogglesInteractions] = useState<boolean>(true);

  useEffect(() => {
    // Initialize socket connection
    socketRef.current = io("http://localhost:5000");

    socketRef.current.on("newMoment", (moment: Moment) => {
      setMoments((prev) => [moment, ...prev]);
    });

    socketRef.current.on("momentExpired", (momentId: string) => {
      setMoments((prev) => prev.filter((m) => m.id !== momentId));
      if (selectedMoment && selectedMoment.id === momentId) {
        setScreen("home");
        alert("Moment Expired: This moment has ended.");
      }
    });

    socketRef.current.on(
      "newInteraction",
      ({
        momentId,
        interaction,
      }: {
        momentId: string;
        interaction: Interaction;
      }) => {
        if (selectedMoment && selectedMoment.id === momentId) {
          setInteractions((prev) => [...prev, interaction]);

          // Handle different interaction types
          if (interaction.type === "audio") {
            playCheerSound();
          } else if (interaction.type === "gift") {
            showGiftAnimation(interaction.content);
          }
        }
      }
    );

    // Initialize camera for video calls
    initializeCamera();
    loadActiveMoments();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [togglesInteractions]);

  // Scroll to bottom when new interactions are added
  useEffect(() => {
    if (interactionsEndRef.current) {
      interactionsEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [interactions]);

  const initializeCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error("Error accessing camera:", error);
    }
  };

  const loadActiveMoments = async (): Promise<void> => {
    try {
      const response = await axios.get<Moment[]>(`${API_BASE_URL}/moments`);
      setMoments(response.data);
    } catch (error) {
      console.error("Error loading moments:", error);
    }
  };

  const loadMomentInteractions = async (momentId: string): Promise<void> => {
    setLoadingInteractions(true);
    try {
      const response = await axios.get<Interaction[]>(
        `${API_BASE_URL}/moments/${momentId}/interactions`
      );
      setInteractions(response.data);
    } catch (error) {
      console.error("Error loading interactions:", error);
      setInteractions([]);
    } finally {
      setLoadingInteractions(false);
    }
  };

  const createMoment = async (): Promise<void> => {
    if (!description.trim()) {
      alert("Error: Please enter a description for your moment");
      return;
    }

    try {
      const response = await axios.post<Moment>(`${API_BASE_URL}/moments`, {
        description: description.trim(),
        duration,
      });

      setSelectedMoment(response.data);
      setScreen("view");
      socketRef.current?.emit("joinMoment", response.data.id);
      await loadMomentInteractions(response.data.id);
      setDescription("");
    } catch (error) {
      alert("Error: Failed to create moment");
    }
  };

  const joinMoment = async (moment: Moment): Promise<void> => {
    setSelectedMoment(moment);
    setScreen("view");
    setInteractions([]);
    socketRef.current?.emit("joinMoment", moment.id);
    await loadMomentInteractions(moment.id);
  };

  const sendTextSupport = async (): Promise<void> => {
    if (!textMessage.trim() || !selectedMoment) return;

    try {
      await axios.post(
        `${API_BASE_URL}/moments/${selectedMoment.id}/interact`,
        {
          type: "text",
          content: textMessage.trim(),
        }
      );
      setTogglesInteractions((prev) => !prev);
      setTextMessage("");
    } catch (error) {
      console.error("Error sending text support:", error);
    }
  };

  const sendAudioCheer = async (): Promise<void> => {
    if (!selectedMoment) return;

    try {
      await axios.post(
        `${API_BASE_URL}/moments/${selectedMoment.id}/interact`,
        {
          type: "audio",
          content: "cheer",
        }
      );

      setTogglesInteractions((prev) => !prev);
    } catch (error) {
      console.error("Error sending audio cheer:", error);
    }
  };

  const sendGift = async (giftType: string): Promise<void> => {
    if (!selectedMoment) return;

    try {
      await axios.post(
        `${API_BASE_URL}/moments/${selectedMoment.id}/interact`,
        {
          type: "gift",
          content: giftType,
        }
      );
      setTogglesInteractions((prev) => !prev);
    } catch (error) {
      console.error("Error sending gift:", error);
    }
  };

  const startVideoCall = async (): Promise<void> => {
    setCameraVisible(true);
  };

  const playCheerSound = async (): Promise<void> => {
    try {
      const audio = new Audio("/cheer.mp3");
      await audio.play();
    } catch (error) {
      console.error("Error playing sound:", error);
    }
  };

  const showGiftAnimation = (giftType: string): void => {
    // Enhanced gift animation with CSS
    const giftNotification = document.createElement("div");
    giftNotification.className = "gift-notification";
    giftNotification.innerHTML = `
      <div class="gift-animation">
        🎁 ${giftType} received!
      </div>
    `;
    document.body.appendChild(giftNotification);

    setTimeout(() => {
      giftNotification.remove();
    }, 3000);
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

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendTextSupport();
    }
  };

  const getInteractionIcon = (type: string): string => {
    switch (type) {
      case "text":
        return "💬";
      case "audio":
        return "🎉";
      case "gift":
        return "🎁";
      default:
        return "💬";
    }
  };

  if (screen === "create") {
    return (
      <div className="container">
        <div className="header">
          <button className="backButton" onClick={() => setScreen("home")}>
            ← Back
          </button>
          <h1 className="title">Create a Moment</h1>
        </div>

        <div className="createContainer">
          <label className="label">What's happening right now?</label>
          <textarea
            className="descriptionInput"
            placeholder="e.g., 'Big job interview in 15 minutes', 'Need workout motivation', 'Final exam today'"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
          />

          <label className="label">
            How long should this moment be active?
          </label>
          <div className="durationContainer">
            {[15, 30, 60, 120].map((mins) => (
              <button
                key={mins}
                className={`durationButton ${
                  duration === mins ? "durationButtonSelected" : ""
                }`}
                onClick={() => setDuration(mins)}
              >
                <span
                  className={`durationText ${
                    duration === mins ? "durationTextSelected" : ""
                  }`}
                >
                  {mins} min
                </span>
              </button>
            ))}
          </div>

          <button className="createButton" onClick={createMoment}>
            Start Moment
          </button>
        </div>
      </div>
    );
  }

  if (screen === "view" && selectedMoment) {
    return (
      <div className="container">
        <div className="header">
          <button className="backButton" onClick={() => setScreen("home")}>
            ← Back
          </button>
          <h1 className="title">Moment</h1>
          <span className="timeLeft">
            {formatTimeLeft(selectedMoment.expiresAt)}
          </span>
        </div>

        <div className="momentView">
          <div className="momentDescription">
            "{selectedMoment.description}"
          </div>

          {/* Interactions Display */}
          <div className="interactionsSection">
            <h3 className="interactionsTitle">
              Support Messages ({interactions.length})
            </h3>
            <div className="interactionsContainer">
              {loadingInteractions ? (
                <div className="loadingInteractions">Loading messages...</div>
              ) : interactions.length === 0 ? (
                <div className="noInteractions">
                  No messages yet. Be the first to send support!
                </div>
              ) : (
                interactions.map((interaction: any) => (
                  <div key={interaction.id} className="interaction">
                    <div className="interactionHeader">
                      <span className="interactionIcon">
                        {getInteractionIcon(interaction.type)}
                      </span>
                      <span className="interactionType">
                        {interaction.type === "text"
                          ? "Message"
                          : interaction.type === "audio"
                          ? "Cheer"
                          : "Gift"}
                      </span>
                      <span className="interactionTime">
                        {formatTime(interaction.timestamp)}
                      </span>
                    </div>
                    <div className="interactionContent">
                      {interaction.content}
                    </div>
                  </div>
                ))
              )}
              <div ref={interactionsEndRef} />
            </div>
          </div>

          {/* Interaction Buttons */}
          <div className="interactionButtons">
            <button className="interactionButton" onClick={sendAudioCheer}>
              🎉 Cheer
            </button>

            <button className="interactionButton" onClick={startVideoCall}>
              📹 Pep Talk
            </button>

            <button
              className="interactionButton"
              onClick={() => sendGift("virtual coffee")}
            >
              ☕ Coffee
            </button>

            <button
              className="interactionButton"
              onClick={() => sendGift("lucky charm")}
            >
              🍀 Luck
            </button>
          </div>

          {/* Text Input */}
          <div className="textInputContainer">
            <input
              className="textInput"
              type="text"
              placeholder="Send encouragement..."
              value={textMessage}
              onChange={(e) => setTextMessage(e.target.value)}
              onKeyPress={handleKeyPress}
            />
            <button className="sendButton" onClick={sendTextSupport}>
              Send
            </button>
          </div>
        </div>

        {/* Video Call Modal */}
        {cameraVisible && (
          <div className="modalOverlay">
            <div className="modalContent">
              <div className="cameraContainer">
                <video ref={videoRef} className="camera" autoPlay playsInline />
                <div className="cameraControls">
                  <button
                    className="endCallButton"
                    onClick={() => setCameraVisible(false)}
                  >
                    End Call
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Home Screen
  return (
    <div className="container">
      <div className="header">
        <h1 className="title">Momentum</h1>
        {/* <p className="subtitle">Real support for real moments</p> */}
      </div>

      <button
        className="createMomentButton"
        onClick={() => setScreen("create")}
      >
        + Create a Moment
      </button>

      <h2 className="sectionTitle">Active Moments Needing Support</h2>

      <div className="momentsList">
        {moments.length === 0 ? (
          <p className="emptyText">
            No active moments right now. Be the first to create one!
          </p>
        ) : (
          moments.map((item) => (
            <div
              key={item.id}
              className="momentCard"
              onClick={() => joinMoment(item)}
            >
              <p className="momentCardDescription">{item.description}</p>
              <p className="momentCardTime">{formatTimeLeft(item.expiresAt)}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
