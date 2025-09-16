import { BsFingerprint } from "react-icons/bs";
import { GrUserAdmin } from "react-icons/gr";
import MenuItem from ".//MenuItem";
import useRole from "../../../hooks/useRole";
import HostModal from "../../Modal/HostModal";
import { useState } from "react";
import useAuth from '../../../hooks/useAuth';
import useAxiosSecure from "../../../hooks/useAxiosSecure";
import toast from "react-hot-toast";
import LoadingSpinner from "../../Shared/LoadingSpinner";
const GuestMenu = () => {
  const {user,loading}=useAuth();
  const axiosSecure=useAxiosSecure();
  const [role] = useRole();
  const [isHostModalOpen,setIsHostModalOpen]=useState(false);
  const closeModal=()=>{
    setIsHostModalOpen(false);
  }

  const handleHostRequest=async()=>{
    const currentUser={
      name:user?.displayName,
      email:user.email,
      status:'Requested',
      role:'guest'
    };
    try{
      const {data}=await axiosSecure.put(`/users`,currentUser);
      console.log(data);
      if(data.modifiedCount>0){
        return toast.success("Success! Host request has been sent");
      }else{
        return toast.success("Request was already made before! Please wait for admin approval!");
      }
    }catch(err){
      toast.error(err.message);
    }finally{
      closeModal();
    }
  }

  if(loading) return <LoadingSpinner/>
  return (
    <>
      <MenuItem
        icon={BsFingerprint}
        label="My Bookings"
        address="my-bookings"
      />

      {role === "guest" && (
        <button onClick={()=>setIsHostModalOpen(true)} className="flex w-full items-center px-4 py-2 mt-5  transition-colors duration-300 transform text-gray-600  hover:bg-gray-300   hover:text-gray-700 cursor-pointer">
          <GrUserAdmin className="w-5 h-5" />

          <span className="mx-4 font-medium">Become A Host</span>
        </button>
      )}
      <HostModal closeModal={closeModal} isOpen={isHostModalOpen} handleHostRequest={handleHostRequest}/>
    </>
  );
};

export default GuestMenu;
