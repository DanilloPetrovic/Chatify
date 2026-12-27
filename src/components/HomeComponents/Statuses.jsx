import React, { useState, useEffect } from "react";
import { auth, db, getAllUsers } from "../../firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  updateDoc,
  onSnapshot,
  deleteDoc,
} from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import nopfp from "../../photos/nopfp.png";
import { FaHeart, FaRegHeart, FaRegComment, FaTrashAlt } from "react-icons/fa";
import { FiSend } from "react-icons/fi";
import { useFormik } from "formik";
import * as Yup from "yup";

const Statuses = () => {
  const [ownProfile, setOwnProfile] = useState(null);
  const [status, setStatus] = useState([]);
  const [friends, setFriends] = useState([]);
  const [commentsOpenStatusId, setCommentsOpenStatusId] = useState(null);
  const [allUsers, setAllUsers] = useState([]);

  const navigate = useNavigate();

  useEffect(() => {
    const getAllUsersHere = async () => {
      const allUsersRef = await getAllUsers();
      setAllUsers(allUsersRef);
    };

    getAllUsersHere();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        getOwnProfile();
      }
    });

    return () => unsubscribe();
  }, []);

  const getOwnProfile = async () => {
    if (auth.currentUser) {
      const allUsersData = await getAllUsers();
      const ownProfileRef = allUsersData.find(
        (u) => u.username === auth.currentUser.displayName,
      );

      setOwnProfile(ownProfileRef);
    }
  };

  useEffect(() => {
    const getFriends = async () => {
      if (ownProfile) {
        const allUsersData = await getAllUsers();
        const friendsRef = allUsersData.filter((u) =>
          (ownProfile.friends || []).includes(u.id),
        );

        setFriends([...friendsRef, ownProfile]);
      }
    };

    getFriends();
  }, [ownProfile]);

  useEffect(() => {
    if (ownProfile && friends.length > 0) {
      const statusesCollectionRef = collection(db, "statuses");

      const unsubscribe = onSnapshot(statusesCollectionRef, (snapshot) => {
        const filteredData = snapshot.docs.map((d) => ({
          ...d.data(),
          id: d.id,
        }));

        const friendsIDS = friends.map((friend) => friend.id);
        const validStatuses = filteredData.filter((s) =>
          friendsIDS.includes(s.userID),
        );

        const finalStatus = validStatuses.sort(
          (a, b) =>
            new Date(b.createdAt?.toDate?.() || 0) -
            new Date(a.createdAt?.toDate?.() || 0),
        );

        setStatus(finalStatus);
      });

      return () => unsubscribe();
    }
  }, [ownProfile, friends]);

  const handleDelete = async (statusId) => {
    const userResponse = window.confirm(
      "Are you sure you want to delete this status?",
    );

    if (ownProfile && userResponse) {
      const statusDocRef = doc(db, "statuses", statusId);
      await deleteDoc(statusDocRef);
    }
  };

  const handleLike = async (statusId) => {
    if (!ownProfile) return;
    const statusDocRef = doc(db, "statuses", statusId);
    const currentStatus = status.find((s) => s.id === statusId);
    if (!currentStatus) return;

    const whoLiked = [...(currentStatus.likes || [])];
    const alreadyLiked = whoLiked.includes(ownProfile.id);

    const updatedLikes = alreadyLiked
      ? whoLiked.filter((id) => id !== ownProfile.id)
      : [...whoLiked, ownProfile.id];

    setStatus((prevStatuses) =>
      prevStatuses.map((s) =>
        s.id === statusId ? { ...s, likes: updatedLikes } : s,
      ),
    );

    await updateDoc(statusDocRef, { likes: updatedLikes });
  };

  const toggleComments = (statusId) => {
    setCommentsOpenStatusId((prev) => (prev === statusId ? null : statusId));
  };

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

  const formik = useFormik({
    initialValues: {
      commentContent: "",
    },
    validationSchema: Yup.object({
      commentContent: Yup.string().required("Comment is required").max(100),
    }),
    onSubmit: async (values) => {
      if (!ownProfile || !commentsOpenStatusId) return;
      const commentDocRef = doc(db, "statuses", commentsOpenStatusId);
      const currentStatus = status.find((s) => s.id === commentsOpenStatusId);
      if (!currentStatus) return;

      const commentConfig = {
        commentContent: values.commentContent,
        createdAt: new Date(),
        likes: [],
        commentUserID: ownProfile.id,
      };

      const updatedComments = [
        ...(currentStatus.comments || []),
        commentConfig,
      ];

      try {
        await updateDoc(commentDocRef, { comments: updatedComments });
        formik.resetForm();
      } catch (error) {
        console.log(error);
      }
    },
  });

  return (
    <div className="statuses">
      <h2 className="news-h2">Friend&apos;s statuses</h2>
      <div className="all-status">
        {status.length > 0 && friends.length > 0 && ownProfile ? (
          status.map((item) => {
            const likesArr = item.likes || [];
            const commentsArr = item.comments || [];
            const isLiked = likesArr.includes(ownProfile.id);

            return (
              <div className="status-div" key={item.id}>
                <div className="pfp-username-status">
                  {friends
                    .filter((friend) => friend.id === item.userID)
                    .map((friend) => (
                      <div key={friend.id}>
                        <img
                          src={friend.imageURL ? friend.imageURL : nopfp}
                          alt="Profile"
                        />
                        <p
                          className="status-p"
                          onClick={() => navigate("/" + friend.username)}
                        >
                          {friend.username}
                        </p>
                        <p className="status-time">
                          {convertTime(item.createdAt)}
                        </p>
                      </div>
                    ))}
                </div>

                <div className="status-content-div">
                  <p>{item.statusContent}</p>
                </div>

                <div className="status-btns">
                  <button
                    type="button"
                    onClick={() => handleLike(item.id)}
                    className={`like-button ${isLiked ? "is-liked" : ""}`}
                    aria-label="Like status"
                  >
                    {isLiked ? <FaHeart /> : <FaRegHeart />}
                  </button>
                  <p className="l-c-info">{likesArr.length}</p>

                  <button
                    type="button"
                    onClick={() => toggleComments(item.id)}
                    className="comment-button"
                    aria-label="Toggle comments"
                  >
                    <FaRegComment />
                  </button>
                  <p className="l-c-info">{commentsArr.length}</p>

                  {item.userID === ownProfile.id ? (
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="delete-status"
                      aria-label="Delete status"
                    >
                      <FaTrashAlt />
                    </button>
                  ) : null}
                </div>

                {commentsOpenStatusId === item.id ? (
                  <div className="status-comments-div">
                    <h4>
                      Comments{" "}
                      <span className="comments-span">
                        {commentsArr.length}
                      </span>
                    </h4>

                    <div className="all-comments">
                      {commentsArr.length > 0 ? (
                        commentsArr.map((c, index) => (
                          <div className="single-comment-div" key={index}>
                            {allUsers
                              .filter((u) => u.id === c.commentUserID)
                              .map((u) => (
                                <div
                                  className="comment-pfp-username"
                                  key={u.id}
                                >
                                  <img
                                    src={u.imageURL ? u.imageURL : nopfp}
                                    alt="Commenter"
                                  />
                                  <p
                                    className="status-p"
                                    onClick={() => navigate("/" + u.username)}
                                  >
                                    {u.username}
                                  </p>
                                  <p className="status-time">
                                    {convertTime(c.createdAt)}
                                  </p>
                                </div>
                              ))}
                            <p className="comment-content-p">
                              {c.commentContent}
                            </p>
                          </div>
                        ))
                      ) : (
                        <p className="tancots">No comments yet!</p>
                      )}
                      <form
                        onSubmit={formik.handleSubmit}
                        className="add-comment-div"
                      >
                        <input
                          name="commentContent"
                          onBlur={formik.handleBlur}
                          onChange={formik.handleChange}
                          value={formik.values.commentContent}
                          placeholder="Your comment..."
                        />
                        <button type="submit" aria-label="Send comment">
                          <FiSend />
                        </button>
                      </form>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })
        ) : status.length === 0 && ownProfile ? (
          <h5 className="welcome-h5">Welcome, {ownProfile.username}!</h5>
        ) : null}
      </div>
    </div>
  );
};

export default Statuses;
