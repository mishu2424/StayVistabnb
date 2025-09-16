import { useState } from "react";
import AddRoomForm from "../../../../components/Form/AddRoomForm/AddRoomForm";
import toast from "react-hot-toast";
import { ImageBBUpload } from "../../../../api/utility";
import useAuth from "../../../../hooks/useAuth";
import useAxiosSecure from "../../../../hooks/useAxiosSecure";
import { useMutation } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
const AddRoom = () => {
  const { user, setLoading } = useAuth();
  const axiosSecure = useAxiosSecure();
  const navigate=useNavigate();
  const [imageFile, setImageFile] = useState();
  const [imageText, setImageText] = useState("Upload Image");

  const [dates, setDates] = useState([
    {
      startDate: new Date(),
      endDate: null,
      key: "selection",
    },
  ]);

  const handleDateRange = (range, dates) => {
    console.log(range, dates);
    setDates([range.selection]);
  };

  const handleImagePreview = (image) => {
    setImageFile(URL.createObjectURL(image));
    setImageText(image.name);
  };

  const { mutateAsync } = useMutation({
    mutationFn: async (roomData) => {
      const { data } = await axiosSecure.post("/rooms", roomData);
      return data;
    },
    onSuccess: () => {
      toast.success("Room has been added successfully");
      setLoading(false);
      navigate('/dashboard/my-listings');
    },
  });

  const handleAddRoom = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const location = form.get("location");
    const category = form.get("category");
    const to = dates[0].endDate;
    const from = dates[0].startDate;
    const title = form.get("title");
    const price = form.get("price");
    const guests = form.get("total_guest");
    const bedrooms = form.get("bedrooms");
    const bathrooms = form.get("bathrooms");
    const description = form.get("description");
    const image = form.get("image");
    const formData = new FormData();
    formData.append("image", image);
    const host = {
      name: user?.displayName || "Unknown",
      email: user?.email,
      image: user?.photoURL,
    };

    try {
      setLoading(true);
      const img = await ImageBBUpload(formData);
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
      console.log(img, dates);

      await mutateAsync(roomData);
    } catch (err) {
      toast.error(err.message);
      setLoading(false);
    }
  };

  return (
    <div>
      <Helmet>
        <title>Add Room | Dashboard</title>
      </Helmet>
      Add room
      <AddRoomForm
        dates={dates}
        handleDateRange={handleDateRange}
        handleAddRoom={handleAddRoom}
        handleImagePreview={handleImagePreview}
        imageFile={imageFile}
        imageText={imageText}
      />
    </div>
  );
};

export default AddRoom;
