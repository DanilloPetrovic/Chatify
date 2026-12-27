import React, { useEffect, useState } from "react";
import "./Sidebar.css";
import { auth, db } from "../../firebase";
import nopfp from "../../photos/nopfp.png";
import { getDocs, collection } from "firebase/firestore";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { IoIosArrowBack } from "react-icons/io";
import { onAuthStateChanged } from "firebase/auth";
import Loading from "../Loading/Loading";
import NewGroup from "./NewGroup";
import grouppfp from "../../photos/Untitled design (5).png";

const Sidebar = () => {
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { username } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [userFirestore, setUserFirestore] = useState(null);
  const [usernames, setUsernames] = useState([]);
  const [searchValue, setSearchValue] = useState("");
  const [searchResult, setSearchResult] = useState([]);
  const [friends, setFriends] = useState([]);
  const [groups, setGroups] = useState([]);
  const location = useLocation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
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
    const filteredData = data.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    }));

    const currentProfile = filteredData.find((u) => u.username === displayName);

    const usernamesList = filteredData.map((u) => u.username).filter(Boolean);

    const friendIds = currentProfile?.friends || [];
    const friendsRef = filteredData.filter((u) => friendIds.includes(u.id));

    setFriends(friendsRef);
    setUsernames(usernamesList);
    setUserFirestore(currentProfile || null);

    const groupIds = currentProfile?.groups || [];
    if (groupIds.length > 0) {
      const groupsCollection = collection(db, "chats");
      const groupData = await getDocs(groupsCollection);
      const myGroups = groupData.docs
        .map((doc) => ({
          ...doc.data(),
          id: doc.id,
        }))
        .filter((group) => groupIds.includes(group.id));

      setGroups(myGroups);
    } else {
      setGroups([]);
    }

    setIsLoading(false);
  };

  useEffect(() => {
    if (searchValue.trim().length > 0) {
      const searchValueLower = searchValue.trim().toLowerCase();
      const currentName = auth.currentUser?.displayName || user?.displayName;
      const usernamesResult = usernames.filter(
        (name) =>
          name.toLowerCase().includes(searchValueLower) && name !== currentName,
      );

      setSearchResult(usernamesResult);
    } else {
      setSearchResult([]);
    }
  }, [searchValue, usernames, user]);

  const handleImgError = (fallback) => (e) => {
    if (e.currentTarget.dataset.fallbackApplied === "true") return;
    e.currentTarget.dataset.fallbackApplied = "true";
    e.currentTarget.src = fallback;
  };

  if (isLoading) {
    return <Loading />;
  }

  const profileTarget = user?.displayName || userFirestore?.username || "";
  const ownAvatar =
    userFirestore?.imageURL && userFirestore.imageURL.trim().length > 0
      ? userFirestore.imageURL
      : nopfp;

  return (
    <div className="sidebar">
      {username || location.pathname !== "/" ? (
        <div className="back-to-home-div">
          <button
            type="button"
            className="back-to-home"
            onClick={() => {
              navigate("/");
            }}
          >
            <IoIosArrowBack />
          </button>
        </div>
      ) : (
        <div className="pfp-username">
          <img
            onClick={() => {
              if (profileTarget) {
                navigate("/" + profileTarget);
              }
            }}
            className="pfp-image"
            src={ownAvatar}
            onError={handleImgError(nopfp)}
            alt={profileTarget || "Profile"}
          />

          {profileTarget ? (
            <p
              onClick={() => {
                navigate("/" + profileTarget);
              }}
              className="username-p"
            >
              {profileTarget}
            </p>
          ) : null}
        </div>
      )}

      <div className="search-div">
        <input
          onChange={(event) => setSearchValue(event.target.value)}
          className="search-input"
          placeholder="Search..."
          value={searchValue}
        />
        {searchResult.length > 0
          ? searchResult.map((name, i) => (
              <div
                onClick={() => {
                  navigate("/" + name);
                  window.location.reload();
                }}
                className="search-result-div"
                key={i}
              >
                <p className="search-result-p">{name}</p>
              </div>
            ))
          : null}
      </div>

      <div className="to-chat">
        <div className="freinds-div">
          <p className="to-chat-p">Friends</p>
          {friends.length > 0 ? (
            friends.map((friend) => (
              <div
                className="friend-div"
                key={friend.id}
                onClick={() => {
                  navigate("/chat/" + friend.username);
                  window.location.reload();
                }}
              >
                <img
                  src={
                    friend.imageURL && friend.imageURL.trim().length > 0
                      ? friend.imageURL
                      : nopfp
                  }
                  onError={handleImgError(nopfp)}
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate("/" + friend.username);
                    window.location.reload();
                  }}
                  alt={friend.username}
                />
                <p>{friend.username}</p>
              </div>
            ))
          ) : (
            <p className="uhnaaf">You have not added any friends</p>
          )}
        </div>

        <div className="groups-div">
          <div className="groups-header">
            <p className="to-chat-p">Groups</p>
            <button
              type="button"
              onClick={() => setIsCreateGroupOpen((prev) => !prev)}
            >
              {isCreateGroupOpen ? "-" : "+"}
            </button>
          </div>

          {isCreateGroupOpen ? <NewGroup /> : null}

          {groups.length > 0 ? (
            groups.map((group) => (
              <div
                className="group-div"
                onClick={() => {
                  navigate("/group/" + group.groupName);
                  window.location.reload();
                }}
                key={group.id}
              >
                <img
                  className="group-pfp"
                  src={
                    group.imageURL && group.imageURL.trim().length > 0
                      ? group.imageURL
                      : grouppfp
                  }
                  onError={handleImgError(grouppfp)}
                  alt={group.groupName}
                />
                <p className="group-p">{group.groupName}</p>
              </div>
            ))
          ) : (
            <p className="uhnaaf">You are not member of any group</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
