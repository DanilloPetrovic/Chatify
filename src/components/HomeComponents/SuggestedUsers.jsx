import React, { useState, useEffect } from "react";
import { auth, getAllUsers } from "../../firebase";
import { onAuthStateChanged } from "firebase/auth";
import nopfp from "../../photos/nopfp.png";
import { useNavigate } from "react-router-dom";

const SuggestedUsers = () => {
  const [ownProfile, setOwnProfile] = useState(null);
  const [randomUsers, setRandomUsers] = useState([]);
  const navigate = useNavigate();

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
      const allUsers = await getAllUsers();
      const ownProfileRef = allUsers.find(
        (u) => u.username === auth.currentUser.displayName,
      );

      setOwnProfile(ownProfileRef);
    }
  };

  useEffect(() => {
    const getRandomUsers = async () => {
      if (ownProfile) {
        const allUsers = await getAllUsers();
        const validUsers = allUsers.filter(
          (user) =>
            !(ownProfile.friends || []).includes(user.id) &&
            user.id !== ownProfile.id,
        );

        if (validUsers.length > 0) {
          const picked = new Set();
          const numUsersToSelect = Math.min(3, validUsers.length);

          while (picked.size < numUsersToSelect) {
            const randomIndex = Math.floor(Math.random() * validUsers.length);
            picked.add(validUsers[randomIndex]);
          }

          setRandomUsers([...picked]);
        } else {
          setRandomUsers([]);
        }
      }
    };

    getRandomUsers();
  }, [ownProfile]);

  return (
    <div className="suggested-users">
      <div className="suggetsted-users-div">
        <h3>Suggested users</h3>
        {randomUsers.length > 0
          ? randomUsers.map((user) => (
              <div className="randomuser-div" key={user.id}>
                <img
                  className="suggested-img"
                  src={user.imageURL ? user.imageURL : nopfp}
                  alt={user.username}
                />
                <p onClick={() => navigate("/" + user.username)}>
                  {user.username}
                </p>
              </div>
            ))
          : null}
      </div>
    </div>
  );
};

export default SuggestedUsers;
