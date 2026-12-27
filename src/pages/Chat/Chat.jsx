import React, { useState, useEffect, useRef } from "react";
import "./Chat.css";
import Sidebar from "../../components/Sidebar/Sidebar";
import { auth, db } from "../../firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  getDocs,
  collection,
  onSnapshot,
  updateDoc,
  doc,
} from "firebase/firestore";
import { useParams, useNavigate } from "react-router-dom";
import EmojiPicker from "emoji-picker-react";
import { FaSmile } from "react-icons/fa";
import { FiSend, FiTrash2 } from "react-icons/fi";
import nopfp from "../../photos/nopfp.png";
import { useFormik } from "formik";
import * as Yup from "yup";
import Loading from "../../components/Loading/Loading";

const Chat = () => {
  const [ownProfile, setOwnProfile] = useState();
  const [userFirestore, setUserFirestore] = useState();
  const { username } = useParams();
  const [isLoading, setIsLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [currentChat, setCurrentChat] = useState([]);

  const navigate = useNavigate();
  const endRef = useRef(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        getUserFirestore(currentUser.displayName);
      } else {
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const getUserFirestore = async (displayName) => {
    const userCollection = collection(db, "users");
    const data = await getDocs(userCollection);
    const filteredData = data.docs.map((d) => ({
      ...d.data(),
      id: d.id,
    }));

    const userFirestoreVar = filteredData.find((u) => u.username === username);

    const ownProfileVar = filteredData.find((u) => u.username === displayName);

    setOwnProfile(ownProfileVar);
    setUserFirestore(userFirestoreVar);
    setIsLoading(false);
  };

  useEffect(() => {
    if (ownProfile && userFirestore) {
      const chatsCollection = collection(db, "chats");
      const unsubscribe = onSnapshot(chatsCollection, (snapshot) => {
        const filteredData = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter(
            (chat) =>
              (chat.users || []).includes(userFirestore.id) &&
              (chat.users || []).includes(ownProfile.id) &&
              chat.chatType === "normal",
          );

        setCurrentChat(filteredData);
      });

      return () => unsubscribe();
    }
  }, [ownProfile, userFirestore]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentChat]);

  const handleEmoji = (e) => {
    formik.setFieldValue("message", formik.values.message + e.emoji);
    setIsOpen(false);
  };

  const handleDelete = async (index) => {
    const userResponse = window.confirm(
      "Are you sure you want to delete this message?",
    );

    if (userResponse && currentChat.length > 0) {
      const chatDocRef = doc(db, "chats", currentChat[0].id);
      const updatedMessages = (currentChat[0].messages || []).filter(
        (_, i) => i !== index,
      );
      await updateDoc(chatDocRef, { messages: updatedMessages });
    }
  };

  const formik = useFormik({
    initialValues: {
      message: "",
    },
    validationSchema: Yup.object({
      message: Yup.string().required(),
    }),
    onSubmit: async (values) => {
      if (ownProfile && currentChat.length > 0) {
        const chatDocRef = doc(db, "chats", currentChat[0].id);
        const messageConstructor = {
          messageText: values.message,
          senderId: ownProfile.id,
          sendAt: new Date(),
          isSeen: false,
        };

        const updatedMessageArr = [
          ...(currentChat[0].messages || []),
          messageConstructor,
        ];

        await updateDoc(chatDocRef, { messages: updatedMessageArr });
        formik.resetForm();
      }
    },
  });

  const convertTime = (time) => {
    if (!time || !time.toDate) {
      return "N/A";
    }
    const toDateRef = time.toDate();
    const toDateRefArr = toDateRef.toString().split(" ");

    return `${toDateRefArr[1]} ${toDateRefArr[2]} ${toDateRefArr[4].substring(
      0,
      5,
    )}`;
  };

  if (isLoading) {
    return <Loading />;
  }

  return (
    <div className="chat">
      <div className="sidebar-div">
        <Sidebar />
      </div>

      <div className="main-div chat-div">
        <div className="chat-header" onClick={() => navigate("/" + username)}>
          {userFirestore ? (
            <div className="header-container">
              <div className="header-img-div">
                <img
                  src={userFirestore.imageURL ? userFirestore.imageURL : nopfp}
                  alt="Profile"
                />
              </div>

              <div className="header-username-div">
                <p>{userFirestore.username}</p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="main-chat">
          {currentChat.length > 0 && userFirestore && ownProfile ? (
            <div className="all-messages-div">
              {(currentChat[0].messages || []).map((message, index) =>
                message.senderId === ownProfile.id ? (
                  <div className="my-message-div" key={index}>
                    <div className="message-content my-message-group">
                      <div className="pfp-message-group">
                        <p className="my-message-p">{message.messageText}</p>
                        <img
                          src={
                            ownProfile.imageURL ? ownProfile.imageURL : nopfp
                          }
                          alt="My Profile"
                        />
                      </div>
                      <div className="time-delete-div">
                        <p className="message-time">
                          {convertTime(message.sendAt)}
                        </p>
                        <button
                          type="button"
                          className="delete-message"
                          onClick={() => handleDelete(index)}
                          aria-label="Delete message"
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="other-message-div" key={index}>
                    <div className="message-content my-message-group">
                      <div className="pfp-message-group">
                        <img
                          src={
                            userFirestore.imageURL
                              ? userFirestore.imageURL
                              : nopfp
                          }
                          alt="Other Profile"
                        />
                        <p className="send-at-p">{message.messageText}</p>
                      </div>
                      <p className="message-time">
                        {convertTime(message.sendAt)}
                      </p>
                    </div>
                  </div>
                ),
              )}
              <div ref={endRef}></div>
            </div>
          ) : null}
        </div>

        <form className="inputs-header-div" onSubmit={formik.handleSubmit}>
          <input
            name="message"
            onBlur={formik.handleBlur}
            onChange={formik.handleChange}
            value={formik.values.message}
            placeholder="Enter your message..."
          />

          <button
            type="submit"
            className="chat-send-button"
            aria-label="Send message"
          >
            <FiSend />
          </button>

          <div className="emoji-div">
            <button
              type="button"
              className="emoji-picker-button"
              onClick={() => setIsOpen((prev) => !prev)}
              aria-label="Toggle emoji picker"
            >
              <FaSmile />
            </button>
            {isOpen && (
              <div className="picker">
                <EmojiPicker onEmojiClick={handleEmoji} />
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default Chat;
