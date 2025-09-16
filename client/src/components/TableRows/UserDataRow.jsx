import PropTypes from "prop-types";
import UpdateUserModal from "../Modal/UpdateUserModal";
import { useState } from "react";
import toast from "react-hot-toast";
import useAxiosSecure from "../../hooks/useAxiosSecure";
import useAuth from "../../hooks/useAuth";
import Swal from 'sweetalert2'
import { useMutation } from "@tanstack/react-query";
import useRole from "../../hooks/useRole";

const UserDataRow = ({ user, refetch }) => {
  const { user: loggedInUser } = useAuth();
  const axiosSecure = useAxiosSecure();
  const [isOpen, setIsOpen] = useState(false);
  //   console.log(user);
  const [role]=useRole();

  const modalHandler = async (selected) => {
    // Admin cannot change their own role
    if (loggedInUser?.email === user?.email)
      return toast.error("Admin cannot change their role");

    // Admin cannot change the role of a user who has not requested for the change of role.
    if (user?.status === "Verified" && role==='guest')
      return toast.error(
        "Cannot change the role unless the user sends a request to change it"
      );
    console.log(selected);
    const updatedRole = {
      role: selected,
      status: "Verified",
    };
    try {
      await axiosSecure.patch(`/update-user-role/${user?.email}`, updatedRole);
      toast.success("Role updated");
      refetch();
      setIsOpen(false);
    } catch (err) {
      toast.error(err.message);
      setIsOpen(false);
    }
  };

  const {mutateAsync}=useMutation({
    mutationKey:['block-user'],
    mutationFn:async(user)=>{
      const {data}=await axiosSecure.delete(`/block-user/${user?.email}`);
      return data;
    }
  })

  const handleBlockUser = async (user) => {
    if (loggedInUser?.email === user?.email)
      return toast.error("Admin cannot block their own account");
    try {
      Swal.fire({
        title: "Are you sure?",
        text: "You won't be able to revert this!",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
        confirmButtonText: "Yes, delete it!",
      }).then(async(result) => {
        if (result.isConfirmed) {
          try{
            await mutateAsync(user);
            refetch();
            Swal.fire({
            title: "Deleted!",
            text: "Your file has been deleted.",
            icon: "success",
          });
          }catch(err){
            toast.error(err.message);
          }
        }
      });
    } catch (err) {
      toast.error(err.message);
    }
  };
  return (
    <tr>
      <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
        <p className="text-gray-900 whitespace-no-wrap">{user?.email}</p>
      </td>
      <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
        <p className="text-gray-900 whitespace-no-wrap">{user?.role}</p>
      </td>
      <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
        {user?.status ? (
          <p
            className={`${
              user.status === "Verified" ? "text-green-500" : "text-yellow-500"
            } whitespace-no-wrap`}
          >
            {user.status}
          </p>
        ) : (
          <p className="text-red-500 whitespace-no-wrap">Unavailable</p>
        )}
      </td>

      <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm space-x-2">
        <button
          onClick={() => setIsOpen(true)}
          className="relative cursor-pointer inline-block px-3 py-1 font-semibold text-green-900 leading-tight"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-green-200 opacity-50 rounded-full"
          ></span>
          <span className="relative">Update Role</span>
        </button>
        {/* Update User Modal */}
        <UpdateUserModal
          isOpen={isOpen}
          setIsOpen={setIsOpen}
          user={user}
          modalHandler={modalHandler}
        />

        <button
          onClick={()=>handleBlockUser(user)}
          className="relative cursor-pointer inline-block px-3 py-1 font-semibold text-red-900 leading-tight"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-red-100 opacity-50 rounded-full"
          ></span>
          <span className="relative">Block User</span>
        </button>
      </td>
    </tr>
  );
};

UserDataRow.propTypes = {
  user: PropTypes.object,
  refetch: PropTypes.func,
};

export default UserDataRow;
