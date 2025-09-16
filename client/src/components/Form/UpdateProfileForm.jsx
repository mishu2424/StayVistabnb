import PropTypes from "prop-types";
import useAuth from "../../hooks/useAuth";
import { TbFidgetSpinner } from "react-icons/tb";
const UpdateProfileForm = ({ handleUpdateProfile }) => {
  const { loading } = useAuth();
  return (
    <form
      onSubmit={handleUpdateProfile}
      noValidate=""
      action=""
      className="space-y-6 ng-untouched ng-pristine ng-valid"
    >
      <div>
        <label htmlFor="email" className="block mb-2 text-sm">
          Name
        </label>
        <input
          type="text"
          name="name"
          id="name"
          placeholder="Enter Your Name Here"
          className="w-full px-3 py-2 border rounded-md border-gray-300 focus:outline-rose-500 bg-gray-200 text-gray-900"
          data-temp-mail-org="0"
        />
      </div>
      <div>
        <label htmlFor="image" className="block mb-2 text-sm">
          Select Image:
        </label>
        <input required type="file" id="image" name="image" accept="image/*" />
      </div>

      <button
        disabled={loading}
        type="submit"
        className="bg-[#F43F5E] px-7 py-1 rounded-lg text-white cursor-pointer hover:bg-[#af4053]"
      >
        {loading ? (
          <TbFidgetSpinner className="animate-spin m-auto" />
        ) : (
          "Update"
        )}
      </button>
    </form>
  );
};

UpdateProfileForm.propTypes = {
  handleUpdateProfile: PropTypes.func,
};
export default UpdateProfileForm;
