import PropTypes from "prop-types";
import Button from "../Shared/Button/Button";
import { useState } from "react";
import { DateRange } from "react-date-range";
import { differenceInCalendarDays } from "date-fns";
import BookingModal from "../Modal/BookingModal";
import useAuth from "../../hooks/useAuth";
const RoomReservation = ({ room, isOpen, setIsOpen, closeModal, refetch }) => {
  const { user } = useAuth();
  const [state, setState] = useState([
    {
      startDate: new Date(room?.from),
      endDate: new Date(room?.to),
      key: "selection",
    },
  ]);

  const nights = Math.max(1, differenceInCalendarDays(room?.to, room?.from));

  const totalPrice = (
    nights * room?.price +
    nights * room?.price * 0.13
  ).toFixed(2);
  return (
    <div className="rounded-xl border-[1px] border-neutral-200 overflow-hidden bg-white">
      <div className="flex items-center gap-1 p-4">
        <div className="text-2xl font-semibold">$ {room?.price}</div>
        <div className="font-light text-neutral-600">night</div>
      </div>
      <hr />
      <div className="flex justify-center">
        {/* Calender */}
        <DateRange
          rangeColors={["#F7637A"]}
          showDateDisplay={false}
          onChange={() => {}}
          moveRangeOnFirstSelection={false}
          ranges={state}
        />
      </div>
      <hr />
      <div className="p-4">
        <Button
          disabled={room?.booked}
          onClick={() => setIsOpen(true)}
          label={room?.booked ? "Reserved" : "Reserve"}
        />
        <BookingModal
          refetch={refetch}
          closeModal={closeModal}
          isOpen={isOpen}
          bookingInfo={{
            ...room,
            price: totalPrice,
            guest: {
              name: user?.displayName,
              email: user?.email,
              image: user?.photoURL,
            },
          }}
        />
      </div>
      <hr />
      <div className="p-4 flex items-center justify-between font-semibold text-lg">
        <div>Total</div>
        <div>
          ${totalPrice}
          <small className="font-thin text-xs"> with tax</small>
        </div>
      </div>
    </div>
  );
};

RoomReservation.propTypes = {
  room: PropTypes.object,
  isOpen: PropTypes.bool,
  setIsOpen: PropTypes.func,
  closeModal: PropTypes.func,
  refetch: PropTypes.func,
};

export default RoomReservation;
