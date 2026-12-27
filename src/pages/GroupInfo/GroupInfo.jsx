import React, { useState, useEffect } from "react";
import "./GroupInfo.css";
import Sidebar from "../../components/Sidebar/Sidebar";
import Loading from "../../components/Loading/Loading";
import { db, auth } from "../../firebase";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate, useParams } from "react-router-dom";
import grouppfp from "../../photos/Untitled design (5).png";
import nopfp from "../../photos/nopfp.png";
import { FiEdit2, FiLogOut, FiTrash2, FiUserPlus } from "react-icons/fi";

const GroupInfo = () => {
  const [user, setUser] = useState(null);
  const [ownProfile, setOwnProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentChat, setCurrentChat] = useState(null);
  const [members, setMembers] = useState([]);
  const [admins, setAdmins] = useState([]);

  const navigate = useNavigate();
  const { groupname } = useParams();
  const userCollection = collection(db, "users");
  const groupCollection = collection(db, "chats");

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
    const data = await getDocs(userCollection);
    const filteredData = data.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    }));

    const ownProfileVar = filteredData.find((u) => u.username === displayName);

    setOwnProfile(ownProfileVar || null);
    setIsLoading(false);
  };

  useEffect(() => {
    const getGroupInfo = async () => {
      const data = await getDocs(groupCollection);
      const filteredData = data.docs.map((doc) => ({
        ...doc.data(),
        id: doc.id,
      }));

      const thisGroup = filteredData.filter(
        (group) => group.groupName === groupname,
      );

      setCurrentChat(thisGroup.length > 0 ? thisGroup[0] : null);
    };

    getGroupInfo();
  }, [groupname]);

  useEffect(() => {
    const getMembersAndAdmins = async () => {
      if (currentChat) {
        const data = await getDocs(userCollection);
        const filteredData = data.docs.map((doc) => ({
          ...doc.data(),
          id: doc.id,
        }));

        const membersRef = filteredData.filter((u) =>
          (currentChat.users || []).includes(u.id),
        );

        const adminsRef = filteredData.filter((u) =>
          (currentChat.groupAdmin || []).includes(u.id),
        );

        setAdmins(adminsRef);
        setMembers(membersRef);
      }
    };

    getMembersAndAdmins();
  }, [currentChat]);

  const handleLeaveGroup = async () => {
    if (ownProfile && currentChat) {
      const ownProfileDocRef = doc(db, "users", ownProfile.id);
      const currentChatDocRef = doc(db, "chats", currentChat.id);

      const updatedOwnProfileGroupArr = (ownProfile.groups || []).filter(
        (group) => group !== currentChat.id,
      );

      const updatedGroupUsersArr = (currentChat.users || []).filter(
        (u) => u !== ownProfile.id,
      );

      const updatedGroupAdminArr = (currentChat.groupAdmin || []).filter(
        (u) => u !== ownProfile.id,
      );

      try {
        await updateDoc(ownProfileDocRef, {
          groups: updatedOwnProfileGroupArr,
        });

        await updateDoc(currentChatDocRef, {
          users: updatedGroupUsersArr,
          groupAdmin: updatedGroupAdminArr,
        });

        if (
          updatedGroupAdminArr.length === 0 &&
          updatedGroupUsersArr.length > 0
        ) {
          await updateDoc(currentChatDocRef, {
            groupAdmin: [updatedGroupUsersArr[0]],
          });
        }

        if (
          updatedGroupAdminArr.length === 0 &&
          updatedGroupUsersArr.length === 0
        ) {
          await deleteDoc(currentChatDocRef);
        }

        navigate("/");
      } catch (error) {
        console.log(error);
      }
    }
  };

  if (isLoading) {
    return <Loading />;
  }

  return (
    <div className="group-info">
      <div className="sidebar-div">
        <Sidebar />
      </div>

      <div className="main-div group-info-div">
        <div className="grouppfp-groupname">
          {currentChat ? (
            <div className="grouppfp-groupname-container">
              <img
                className="pfp-profile"
                src={currentChat.imageURL ? currentChat.imageURL : grouppfp}
                alt="Group"
              />
              <p className="username-profile">{currentChat.groupName}</p>
            </div>
          ) : null}
        </div>

        <div className="members-admins-div">
          {currentChat ? (
            <div className="members-admins">
              <div className="admins-div">
                <h6 className="admins-h6">Admins</h6>
                <p className="admins-p">
                  {(currentChat.groupAdmin || []).length}
                </p>
              </div>
              <div className="members-div">
                <h6 className="members-h6">Members</h6>
                <p className="admins-p">{(currentChat.users || []).length}</p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="group-info-down-div">
          <div className="group-info-admins-div">
            <h6>Admins</h6>
            {currentChat && admins.length > 0
              ? admins.map((member, i) => (
                  <div className="admin-user-div" key={member.id || i}>
                    <img
                      src={member.imageURL ? member.imageURL : nopfp}
                      alt={member.username}
                    />
                    <p>{member.username}</p>
                  </div>
                ))
              : null}
          </div>
          <div className="group-info-members-div">
            <h6>Members</h6>
            {currentChat && members.length > 0
              ? members.map((member) => (
                  <div className="member-user-div" key={member.id}>
                    <img
                      src={member.imageURL ? member.imageURL : nopfp}
                      alt={member.username}
                    />
                    <p>{member.username}</p>
                  </div>
                ))
              : null}
          </div>
        </div>

        <div className="group-info-buttons">
          {currentChat && ownProfile ? (
            <div>
              {(currentChat.groupAdmin || []).includes(ownProfile.id) ? (
                <div className="edit-leave-buttons">
                  <button
                    className="edit-group-button"
                    onClick={() =>
                      navigate("/group/" + currentChat.groupName + "/edit")
                    }
                  >
                    Edit Group
                  </button>
                  <button
                    className="leave-group-button"
                    onClick={handleLeaveGroup}
                  >
                    Leave Group
                  </button>
                </div>
              ) : (
                <button
                  className="leave-group-button"
                  onClick={handleLeaveGroup}
                >
                  Leave Group
                </button>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default GroupInfo;
