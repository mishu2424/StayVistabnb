const express = require("express");
const app = express();
require("dotenv").config();
const cors = require("cors");
const cookieParser = require("cookie-parser");
const nodemailer = require("nodemailer");
const cron = require("node-cron");
const { Resend } = require("resend");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const jwt = require("jsonwebtoken");
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

const port = process.env.PORT || 9000;

// api key from resend
const key = "re_8kjDFfgT_z6qq3PZV9wKNA9FkyhzotHk6";
const resend = new Resend(key);
// middleware
const corsOptions = {
  origin: ["http://localhost:5173", "http://localhost:5174"],
  credentials: true,
  optionSuccessStatus: 200,
};
app.use(cors(corsOptions));

app.use(express.json());
app.use(cookieParser());

// send email using nodemailer
const sendEmail = async (emailAddress, emailData) => {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    host: "smtp.gmail.com",
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.TRANSPORT_EMAIL,
      pass: process.env.TRANSPORT_PASS,
    },
  });

  try {
    // Verify SMTP connection
    await transporter.verify();
    console.log("Server is ready to take our messages");

    // Prepare email body
    const mailBody = {
      from: `"StayVista" <${process.env.TRANSPORT_EMAIL}>`,
      to: emailAddress,
      subject: emailData.subject,
      html: emailData.message,
    };

    // Send email
    const info = await transporter.sendMail(mailBody);
    console.log("Email sent:", info.response);
  } catch (err) {
    console.error("Email send failed:", err);
  }
};

// Verify Token Middleware
const verifyToken = async (req, res, next) => {
  const token = req.cookies?.token;
  if (!token) {
    return res.status(401).send({ message: "unauthorized access" });
  }
  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {
    if (err) {
      // console.log(err);
      return res.status(401).send({ message: "unauthorized access" });
    }
    req.user = decoded;
    next();
  });
};

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.xkl5p.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    //collections
    const roomCollections = client.db("StayVista_RESTART").collection("rooms");
    const userCollections = client.db("StayVista_RESTART").collection("users");
    const bookingsCollections = client
      .db("StayVista_RESTART")
      .collection("bookings");
    const blockedUsersCollections = client
      .db("StayVista_RESTART")
      .collection("blocked_users");

    // cron jobs scheduler
    cron.schedule("0 0 * * *", async () => {
      console.log("Running booking check at midnight...");

      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = today.getMonth();
      const dd = today.getDate();

      try {
        // find all bookings ending today (using "to" instead of "endDate")
        const bookingsEndingToday = await bookingsCollections
          .find({
            to: {
              $gte: new Date(yyyy, mm, dd, 0, 0, 0),
              $lt: new Date(yyyy, mm, dd, 23, 59, 59),
            },
          })
          .toArray();

        console.log(
          `Found ${bookingsEndingToday.length} bookings ending today`
        );

        for (let booking of bookingsEndingToday) {
          // notify guest
          if (booking?.guest?.email) {
            await sendEmail(booking.guest.email, {
              subject: "Your booking ends today",
              message: `Hi ${booking.guest.name}, your stay at ${booking.title} ends today. Thank you for booking with StayVista.`,
            });
          }

          // notify host
          if (booking?.host?.email) {
            await sendEmail(booking.host.email, {
              subject: "Your room is available again",
              message: `Hi ${booking.host.name}, your room "${booking.title}" is now free for new reservations.`,
            });
          }

          // update room status (mark as available)
          if (booking?.roomId) {
            await roomCollections.updateOne(
              { _id: new ObjectId(booking.roomId) },
              { $set: { booked: false } }
            );
          }
        }
      } catch (err) {
        console.error("Cron job error:", err);
      }
    });

    // verify admin middleware
    const verifyAdmin = async (req, res, next) => {
      const user = req?.user;

      const query = { email: user?.email };
      const result = await userCollections.findOne(query);
      if (!result || result.role !== "admin")
        return res.status(403).send({ message: "forbidden access" });

      next();
    };

    // verify host middleware
    const verifyHost = async (req, res, next) => {
      const user = req?.user;

      const query = { email: user?.email };
      const result = await userCollections.findOne(query);
      if (!result || result.role !== "host")
        return res.status(403).send({ message: "forbidden access" });

      next();
    };

    // rooms
    app.get("/rooms", async (req, res) => {
      const category = req?.query?.category;
      let query = {};
      if (category && category !== "null") query = { category };
      // console.log(query);
      const result = await roomCollections.find(query).toArray();
      res.send(result);
    });

    app.get("/room/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await roomCollections.findOne(query);
      res.send(result);
    });

    app.post("/rooms", verifyToken, verifyHost, async (req, res) => {
      // console.log("hitting");
      const roomData = req?.body;
      const result = await roomCollections.insertOne(roomData);
      res.send(result);
    });

    // listings
    app.get(
      "/my-listings/:email",
      verifyToken,
      verifyHost,
      async (req, res) => {
        const email = req?.params?.email;
        const query = { "host.email": email };
        const result = await roomCollections.find(query).toArray();
        res.send(result);
      }
    );

    app.patch("/my-listings/:id", verifyToken, verifyHost, async (req, res) => {
      const id = req?.params?.id;
      const roomData = req?.body;

      const query = { _id: new ObjectId(id) };

      const updatedRoom = {
        $set: {
          ...roomData,
        },
      };

      const result = await roomCollections.updateOne(query, updatedRoom);
      res.send(result);
    });

    app.delete(
      "/my-listings/:id",
      verifyToken,
      verifyHost,
      async (req, res) => {
        const id = req?.params?.id;
        const query = { _id: new ObjectId(id) };
        const result = await roomCollections.deleteOne(query);
        res.send(result);
      }
    );

    // auth related api
    app.post("/jwt", async (req, res) => {
      const user = req.body;
      // console.log(user);

      // put them in blocked list
      const blockedAccounts = await blockedUsersCollections.findOne({
        blocked_email: user?.email,
      });
      if (blockedAccounts) {
        // console.log("entered");
        return res
          .status(403)
          .send({ success: false, message: "User is blocked." });
      }
      const token = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, {
        expiresIn: "365d",
      });
      // console.log(token);
      res
        .cookie("token", token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
        })
        .send({ success: true });
    });
    // Logout
    app.get("/logout", async (req, res) => {
      try {
        res
          .clearCookie("token", {
            maxAge: 0,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
          })
          .send({ success: true });
        console.log("Logout successful");
      } catch (err) {
        res.status(500).send(err);
      }
    });

    // user
    app.get(`/users`, verifyToken, verifyAdmin, async (req, res) => {
      const result = await userCollections.find().toArray();
      res.send(result);
    });

    // to get the user role
    app.get("/user/:email", async (req, res) => {
      const email = req?.params?.email;
      const result = await userCollections.findOne({ email });
      res.send(result);
    });

    app.put(`/users`, async (req, res) => {
      const user = req?.body;
      // console.log(user);

      const query = { email: user?.email };
      const options = { upsert: true };
      const userFound = await userCollections.findOne(query);
      if (userFound) {
        if (user?.status === "Requested") {
          const updatedUser = await userCollections.updateOne(query, {
            $set: { status: user?.status },
          });

          sendEmail(user?.email, {
            subject: "Host request",
            message: `Please wait for admin approval.`,
          });
          return res.send(updatedUser);
        } else {
          return res.send(userFound);
        }
      }
      const updatedDoc = {
        $set: {
          ...user,
          timeStamp: Date.now(),
        },
      };
      const result = await userCollections.updateOne(
        query,
        updatedDoc,
        options
      );

      sendEmail(user?.email, {
        subject: "Welcome to the StayVista",
        message: `Visit the features for premium users.`,
      });
      return res.send(result);
    });

    app.patch(
      "/update-user-role/:email",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        const email = req?.params?.email;
        const updatedRole = req?.body;
        // console.log(updatedRole);

        const updatedDoc = {
          $set: {
            role: updatedRole?.role,
            status: updatedRole.status,
            timeStamp: Date.now(),
          },
        };
        const result = await userCollections.updateOne({ email }, updatedDoc);

        if (updatedRole?.role === "admin") {
          sendEmail(email, {
            subject: "Hello Boss!",
            message: `Congratulations! You are an admin now.`,
          });
        }

        if (updatedRole?.role === "host") {
          sendEmail(email, {
            subject: "Approved!",
            message: `Congratulations! You are a host now.`,
          });
        }

        if (updatedRole?.role === "guest") {
          sendEmail(email, {
            subject: "Hello guest!",
            message: `Visit our newest features.`,
          });
        }
        res.send(result);
      }
    );

    // block user information

    app.get("/block-user/:email", async (req, res) => {
      const email = req?.params?.email;
      const query = { blocked_email: email };
      const blockedUser = await blockedUsersCollections.findOne(query);
      console.log(query, blockedUser);
      res.send(blockedUser);
    });

    app.delete(
      "/block-user/:email",
      verifyToken,
      verifyAdmin,
      async (req, res) => {
        const email = req?.params?.email;

        const blockedAccounts = await blockedUsersCollections.findOne({
          blocked_email: email,
        });
        if (blockedAccounts) {
          return res
            .status(403)
            .send({ success: false, message: "User is already blocked." });
        }
        const query = { email };
        const result = await userCollections.deleteOne(query);
        res.send(result);
      }
    );

    // payments
    app.post("/create-payment-intent", async (req, res) => {
      const price = Number(req?.body?.price);
      console.log(price);
      //stripe accepts price in cents which is why converted it into cents by multiplying it with 100;
      const priceInCent = Math.round(price * 100);
      console.log(priceInCent);
      if (!price || priceInCent < 1) return;

      // generate a client secret key
      const { client_secret } = await stripe.paymentIntents.create({
        amount: priceInCent,
        currency: "cad",
        // In the latest version of the API, specifying the `automatic_payment_methods` parameter is optional because Stripe enables its functionality by default.
        automatic_payment_methods: {
          enabled: true,
        },
      });

      res.send({
        clientSecret: client_secret,
      });
    });

    // bookings
    app.get("/my-bookings/:email", verifyToken, async (req, res) => {
      const email = req?.params?.email;
      const query = { "guest.email": email };
      const result = await bookingsCollections.find(query).toArray();
      res.send(result);
    });

    app.post("/bookings", verifyToken, async (req, res) => {
      const bookingData = req?.body;
      const result = await bookingsCollections.insertOne(bookingData);

      // guest email confirmation
      sendEmail(bookingData?.guest?.email, {
        subject: "Booking was successful!",
        message: `You have successfully booked the room. Transaction id:${bookingData?.transactionId}`,
      });

      // host email confirmation
      sendEmail(bookingData?.host?.email, {
        subject: "Room got booked!",
        message: `You room has been booked successfully.`,
      });

      res.send(result);
    });

    // update the status for room data
    app.patch("/update-room/:id", verifyToken, async (req, res) => {
      const id = req?.params?.id;
      const { status } = req?.body;
      const query = { _id: new ObjectId(id) };
      const updatedRoom = {
        $set: {
          booked: status,
        },
      };
      const result = await roomCollections.updateOne(query, updatedRoom);

      // if (result.modifiedCount > 0) {
      //   // guest email confirmation
      //   sendEmail(bookingData?.guest?.email, {
      //     subject: "Booking was successful!",
      //     message: `You have successfully booked the room. Transaction id:${bookingData?.transactionId}`,
      //   });

      //   // host email confirmation
      //   sendEmail(bookingData?.host?.email, {
      //     subject: "Room got booked!",
      //     message: `You room has been booked successfully.`,
      //   });
      // }
      res.send(result);
    });

    app.delete("/my-bookings/:id", verifyToken, async (req, res) => {
      const id = req?.params?.id;
      const query = { _id: new ObjectId(id) };

      const bookingData = await bookingsCollections.findOne(query);
      console.log(bookingData);
      const result = await bookingsCollections.deleteOne(query);

      sendEmail(bookingData?.guest?.email, {
        subject: "Cancelled!",
        message: `Your room booking has been canceled successfully!`,
      });
      sendEmail(bookingData?.host?.email, {
        subject: "Cancelled!",
        message: `Your reservation has been canceled!`,
      });
      res.send(result);
    });

    // manage-bookings
    app.get("/manage-bookings/:email", async (req, res) => {
      const email = req?.params?.email;
      const result = await bookingsCollections
        .find({ "host.email": email })
        .toArray();
      res.send(result);
    });

    // statistics
    // admin stats
    app.get("/admin-stats", verifyToken, verifyAdmin, async (req, res) => {
      const bookings = await bookingsCollections
        .find(
          {},
          {
            projection: {
              date: 1,
              price: 1,
            },
          }
        )
        .toArray();

      // total users
      const totalUsers = await userCollections.countDocuments();
      const totalRooms = await roomCollections.countDocuments();

      //         export const data = [
      //   ['Day', 'Sales'],
      //   ['9', 1000],
      //   ['10', 1170],
      //   ['11', 660],
      //   ['12', 1030],
      // ]
      const chartData = bookings.map((booking) => {
        const day = new Date(booking?.date).getDate();
        const month = new Date(booking?.date).getMonth() + 1;
        const data = [`${day}/${month}`, Number(booking?.price)];
        return data;
      });

      // two ways to insert data in the first index
      // chartData.unshift(['Day','Sales']);
      // another way
      chartData.splice(0, 0, ["Day", "Sales"]);

      const totalSales = bookings?.reduce(
        (sum, booking) => sum + Number(booking?.price),
        0
      );

      // res.send(bookings);
      res.send({
        totalUsers,
        totalRooms,
        totalBookings: bookings.length,
        chartData,
        totalSales,
      });
    });
    // admin stats
    app.get("/host-stats", verifyToken, verifyHost, async (req, res) => {
      const { email } = req?.user;
      const bookings = await bookingsCollections
        .find(
          { "host.email": email },
          {
            projection: {
              date: 1,
              price: 1,
            },
          }
        )
        .toArray();

      // console.log(bookings);
      const { timeStamp } = await userCollections.findOne(
        { email },
        {
          projection: {
            timeStamp: 1,
          },
        }
      );

      const totalRooms = await roomCollections.countDocuments({
        "host.email": email,
      });

      //         export const data = [
      //   ['Day', 'Sales'],
      //   ['9', 1000],
      //   ['10', 1170],
      //   ['11', 660],
      //   ['12', 1030],
      // ]
      const chartData = bookings.map((booking) => {
        const day = new Date(booking?.date).getDate();
        const month = new Date(booking?.date).getMonth()+1;
        const data = [`${day}/${month}`, Number(booking?.price)];
        return data;
      });

      // two ways to insert data in the first index
      chartData.unshift(["Day", "Sales"]);
      // another way
      // chartData.splice(0, 0, ["Day", "Sales"]);

      const totalSales = bookings?.reduce(
        (sum, booking) => sum + Number(booking?.price),
        0
      );

      // res.send(bookings);
      res.send({
        totalBookings: bookings.length,
        totalSales,
        totalRooms,
        timeStamp,
        chartData,
      });
    });

    // guest or normal user stats
    app.get("/stats", verifyToken, async (req, res) => {
      const { email } = req?.user;
      const bookings = await bookingsCollections
        .find(
          { "guest.email": email },
          {
            projection: {
              date: 1,
              price: 1,
            },
          }
        )
        .toArray();

      console.log(bookings);
      const { timeStamp } = await userCollections.findOne(
        { email },
        {
          projection: {
            timeStamp: 1,
          },
        }
      );

      //         export const data = [
      //   ['Day', 'Sales'],
      //   ['9', 1000],
      //   ['10', 1170],
      //   ['11', 660],
      //   ['12', 1030],
      // ]
      const chartData = bookings.map((booking) => {
        const day = new Date(booking?.date).getDate();
        const month = new Date(booking?.date).getMonth()+1;
        const data = [`${day}/${month}`, Number(booking?.price)];
        return data;
      });

      // two ways to insert data in the first index
      chartData.unshift(["Day", "Sales"]);
      // another way
      // chartData.splice(0, 0, ["Day", "Sales"]);

      const totalSales = bookings?.reduce(
        (sum, booking) => sum + Number(booking?.price),
        0
      );

      // res.send(bookings);
      res.send({
        totalBookings: bookings.length,
        totalSales,
        timeStamp,
        chartData,
      });
    });

    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Hello from StayVista Server..");
});

app.get("/email", async (req, res) => {
  const { data, error } = await resend.emails.send({
    from: "Acme <onboarding@resend.dev>",
    to: ["apurbodeymishu856@gmail.com"],
    subject: "Hello World",
    html: "<strong>It works!</strong>",
  });

  if (error) {
    return console.error({ error });
  }
  res.send({ data });
});

app.listen(port, () => {
  console.log(`StayVista is running on port ${port}`);
});
