import React, { useState, useEffect } from "react";
import "./NewGroup.css";
import { auth, db, getAllUsers } from "../../firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  addDoc,
  updateDoc,
  doc,
  arrayUnion,
} from "firebase/firestore";
import nopfp from "../../photos/nopfp.png";
import grouppfp from "../../photos/Untitled design (5).png";

const NewGroup = ({ onGroupCreated }) => {
  const [groupName, setGroupName] = useState("");
  const [friends, setFriends] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [ownProfile, setOwnProfile] = useState(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) return;
      const users = await getAllUsers();
      const me = users.find((u) => u.username === currentUser.displayName);
      setOwnProfile(me || null);
      if (me) {
        const myFriends = users.filter((u) =>
          (me.friends || []).includes(u.id),
        );
        setFriends(myFriends);
      }
    });

    return () => unsubscribe();
  }, []);

  const toggleMember = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    const trimmedName = groupName.trim();

    if (!trimmedName) {
      setError("Enter a group name.");
      return;
    }

    if (!ownProfile) {
      setError("Profile not loaded.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const members = Array.from(new Set([ownProfile.id, ...selectedIds]));
      const groupDocRef = await addDoc(collection(db, "chats"), {
        chatType: "group",
        groupName: trimmedName,
        users: members,
        admins: [ownProfile.id],
        imageURL: grouppfp,
        messages: [],
        createdAt: new Date(),
      });

      await Promise.all(
        members.map((userId) =>
          updateDoc(doc(db, "users", userId), {
            groups: arrayUnion(groupDocRef.id),
          }),
        ),
      );

      setGroupName("");
      setSelectedIds([]);
      if (onGroupCreated) {
        onGroupCreated(groupDocRef.id);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to create group.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="new-group-form" onSubmit={handleCreateGroup}>
      <h4>Create new group</h4>
      <input
        className="new-group-input"
        type="text"
        placeholder="Group name..."
        value={groupName}
        onChange={(e) => setGroupName(e.target.value)}
        maxLength={40}
      />

      <div className="new-group-members">
        {friends.length > 0 ? (
          friends.map((friend) => {
            const checked = selectedIds.includes(friend.id);
            return (
              <label className="new-group-member-item" key={friend.id}>
                <div className="new-group-member-left">
                  <img src={friend.imageURL || nopfp} alt={friend.username} />
                  <span>{friend.username}</span>
                </div>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleMember(friend.id)}
                />
              </label>
            );
          })
        ) : (
          <p className="uhnaaf">No friends to add</p>
        )}
      </div>

      {error ? <p className="new-group-error">{error}</p> : null}

      <div className="new-group-actions">
        <button
          type="submit"
          className="new-group-submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Creating..." : "Create group"}
        </button>
      </div>
    </form>
  );
};

export default NewGroup;
