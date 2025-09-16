import PropTypes from "prop-types";
import { format } from "date-fns";
import DeleteModal from "../Modal/DeleteModal";
import { useState } from "react";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../hooks/useAxiosSecure";
import UpdateRoomModal from "../Modal/UpdateRoomModal";
import useAuth from "../../hooks/useAuth";
import { ImageBBUpload } from "../../api/utility";

const RoomDataRow = ({ room, refetch }) => {
  const queryClient = useQueryClient();
  const axiosSecure = useAxiosSecure();
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const [imageFile, setImageFile] = useState(room?.image || "");
  const [dates, setDates] = useState([
    {
      startDate: new Date(room?.from),
      endDate: new Date(room?.to),
      key: "selection",
    },
  ]);
  let [isOpen, setIsOpen] = useState(false);
  let [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);

  function closeModal() {
    setIsOpen(false);
  }

  function openModal() {
    setIsOpen(true);
  }

  // delete
  const { mutateAsync } = useMutation({
    mutationFn: async (id) => {
      const { data } = await axiosSecure.delete(`/my-listings/${id}`);
      return data;
    },
    onSuccess: () => {
      setLoading(false);
      toast.success("Room has been deleted");
      closeModal();
      // refetch();
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
      queryClient.removeQueries({ queryKey: ["room", room?._id] });
    },
    onError: () => {
      setLoading(false);
      toast.error("Something went wrong");
    },
  });

  const handleDeleteRoom = async (id) => {
    try {
      setLoading(true);
      await mutateAsync(id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  // update
  const { mutateAsync: updateMutateAsync } = useMutation({
    mutationFn: async ({ id, roomData }) => {
      const { data } = await axiosSecure.patch(`/my-listings/${id}`, roomData);
      return data;
    },
    onSuccess: () => {
      setLoading(false);
      toast.success("Updated");
      setIsUpdateModalOpen(false);
      // refetch();
      queryClient.invalidateQueries({ queryKey: ["room", room?._id] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
    onError: () => {
      setLoading(false);
      toast.error("Something went wrong");
    },
  });

  const handleUpdateRoom = async (e, id) => {
    e.preventDefault();
    console.log(id, "room updated!");
    const form = new FormData(e.target);
    const location = form.get("location");
    const category = form.get("category");
    const to = dates[0].endDate.toISOString();
    const from = dates[0].startDate.toISOString();
    const title = form.get("title");
    const price = form.get("price");
    const guests = form.get("total_guest");
    const bedrooms = form.get("bedrooms");
    const bathrooms = form.get("bathrooms");
    const description = form.get("description");
    const image = form.get("image");
    const host = {
      name: user?.displayName || "Unknown",
      email: user?.email,
      image: user?.photoURL,
    };
    let img = room?.image;
    try {
      setLoading(true);
      if (image && image.size > 0) {
        const formData = new FormData();
        formData.append("image", image);

        try {
          const uploadedUrl = await ImageBBUpload(formData); // your function
          img = uploadedUrl;
        } catch (err) {
          toast.error("Image upload failed");
          return;
        }
      }
      const roomData = {
        location,
        category,
        to,
        from,
        title,
        price,
        guests,
        bedrooms,
        bathrooms,
        description,
        host,
        image: img,
      };
      console.log(roomData);
      await updateMutateAsync({ id, roomData });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleImagePreview = (image) => {
    setImageFile(URL.createObjectURL(image));
  };

  return (
    <tr>
      <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <div className="block relative">
              <img
                alt="profile"
                src={room?.image}
                className="mx-auto object-cover rounded h-10 w-15 "
              />
            </div>
          </div>
          <div className="ml-3">
            <p className="text-gray-900 whitespace-no-wrap">{room?.title}</p>
          </div>
        </div>
      </td>
      <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
        <p className="text-gray-900 whitespace-no-wrap">{room?.location}</p>
      </td>
      <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
        <p className="text-gray-900 whitespace-no-wrap">${room?.price}</p>
      </td>
      <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
        <p className="text-gray-900 whitespace-no-wrap">
          {format(new Date(room?.from), "yy/MM/dd")}
        </p>
      </td>
      <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
        <p className="text-gray-900 whitespace-no-wrap">
          {format(new Date(room?.to), "yy/MM/dd")}
        </p>
      </td>
      <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
        <span
          onClick={openModal}
          className="relative cursor-pointer inline-block px-3 py-1 font-semibold text-green-900 leading-tight"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-red-200 opacity-50 rounded-full"
          ></span>
          <span className="relative">Delete</span>
        </span>
        {/* Delete modal */}
        <DeleteModal
          closeModal={closeModal}
          isOpen={isOpen}
          handleDeleteRoom={handleDeleteRoom}
          id={room?._id}
          loading={loading}
        />
      </td>
      <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
        <span
          onClick={() => setIsUpdateModalOpen(true)}
          className="relative cursor-pointer inline-block px-3 py-1 font-semibold text-green-900 leading-tight"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-green-200 opacity-50 rounded-full"
          ></span>
          <span className="relative">Update</span>
        </span>
        {/* Update Modal */}
        <UpdateRoomModal
          setIsUpdateModalOpen={setIsUpdateModalOpen}
          isUpdateModalOpen={isUpdateModalOpen}
          handleUpdateRoom={handleUpdateRoom}
          id={room?._id}
          room={room}
          dates={dates}
          setDates={setDates}
          handleImagePreview={handleImagePreview}
          imageFile={imageFile}
          setImageFile={setImageFile}
          loading={loading}
        ></UpdateRoomModal>
      </td>
    </tr>
  );
};

RoomDataRow.propTypes = {
  room: PropTypes.object,
  refetch: PropTypes.func,
};

export default RoomDataRow;
