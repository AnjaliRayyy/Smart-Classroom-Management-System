require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Classroom = require('./models/Classroom');
const Course = require('./models/Course');
const Timetable = require('./models/Timetable');
const Attendance = require('./models/Attendance');
const Announcement = require('./models/Announcement');
const Assignment = require('./models/Assignment');
const Result = require('./models/Result');
const Booking = require('./models/Booking');

const seedDatabase = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is not defined in .env');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB...');

    // Clear existing collections for a clean demo state
    await Promise.all([
      User.deleteMany({}),
      Classroom.deleteMany({}),
      Course.deleteMany({}),
      Timetable.deleteMany({}),
      Attendance.deleteMany({}),
      Announcement.deleteMany({}),
      Assignment.deleteMany({}),
      Result.deleteMany({}),
      Booking.deleteMany({}),
    ]);
    console.log('Cleared existing collections.');

    // 1. Create Users (password is hashed automatically by User pre-save hook)
    const defaultPassword = 'Password@123';
    const [
      admin,
      teacher1,
      teacher2,
      pendingTeacher,
      student1,
      student2,
      student3,
      student4,
      student5,
    ] = await User.create([
      { name: 'System Admin', email: 'admin@scms.edu', password: defaultPassword, role: 'admin', isApproved: true },
      { name: 'Dr. Rajesh Sharma', email: 'rajesh.sharma@scms.edu', password: defaultPassword, role: 'teacher', isApproved: true },
      { name: 'Prof. Priya Sen', email: 'priya.sen@scms.edu', password: defaultPassword, role: 'teacher', isApproved: true },
      { name: 'Prof. Amitava Das', email: 'amitava.das@scms.edu', password: defaultPassword, role: 'teacher', isApproved: false },
      { name: 'Aarav Mukherjee', email: 'aarav.mukherjee@scms.edu', password: defaultPassword, role: 'student', isApproved: true },
      { name: 'Sneha Chatterjee', email: 'sneha.chatterjee@scms.edu', password: defaultPassword, role: 'student', isApproved: true },
      { name: 'Rohan Banerjee', email: 'rohan.banerjee@scms.edu', password: defaultPassword, role: 'student', isApproved: true },
      { name: 'Ishita Roy', email: 'ishita.roy@scms.edu', password: defaultPassword, role: 'student', isApproved: true },
      { name: 'Vikram Bose', email: 'vikram.bose@scms.edu', password: defaultPassword, role: 'student', isApproved: true },
    ]);

    // 2. Create Classrooms
    const [room101, room102, lab201, aud01] = await Classroom.create([
      { roomNumber: 'CS-101', capacity: 60, description: 'Main Computer Science Lecture Hall' },
      { roomNumber: 'CS-102', capacity: 45, description: 'Smart Classroom with Projector' },
      { roomNumber: 'LAB-201', capacity: 30, description: 'Software Engineering Lab' },
      { roomNumber: 'AUD-01', capacity: 120, description: 'Seminar Auditorium' },
    ]);

    // 3. Create Courses & enroll students
    const [cs101, cs202, cs305] = await Course.create([
      {
        code: 'CS101',
        name: 'Data Structures & Algorithms',
        description: 'Arrays, linked lists, trees, graphs, sorting, and algorithm complexity.',
        teacher: teacher1._id,
        students: [student1._id, student2._id, student3._id, student4._id, student5._id],
      },
      {
        code: 'CS202',
        name: 'Database Management Systems',
        description: 'Relational algebra, SQL, normalization, indexing, and MongoDB.',
        teacher: teacher2._id,
        students: [student1._id, student2._id, student3._id, student4._id],
      },
      {
        code: 'CS305',
        name: 'Software Engineering',
        description: 'SDLC, SRS documentation, UML modeling, testing, and agile workflows.',
        teacher: teacher1._id,
        students: [student1._id, student3._id, student5._id],
      },
    ]);

    // Sync enrolledCourses on student documents
    await Promise.all([
      User.findByIdAndUpdate(student1._id, { enrolledCourses: [cs101._id, cs202._id, cs305._id] }),
      User.findByIdAndUpdate(student2._id, { enrolledCourses: [cs101._id, cs202._id] }),
      User.findByIdAndUpdate(student3._id, { enrolledCourses: [cs101._id, cs202._id, cs305._id] }),
      User.findByIdAndUpdate(student4._id, { enrolledCourses: [cs101._id, cs202._id] }),
      User.findByIdAndUpdate(student5._id, { enrolledCourses: [cs101._id, cs305._id] }),
    ]);

    // 4. Create Clash-Free Timetable Slots
    const [slot1, slot2, slot3, slot4, slot5] = await Timetable.create([
      { course: cs101._id, teacher: teacher1._id, classroom: room101._id, day: 'Monday', startTime: '09:30', endTime: '10:30' },
      { course: cs202._id, teacher: teacher2._id, classroom: room102._id, day: 'Monday', startTime: '11:00', endTime: '12:00' },
      { course: cs305._id, teacher: teacher1._id, classroom: lab201._id, day: 'Tuesday', startTime: '10:00', endTime: '11:30' },
      { course: cs101._id, teacher: teacher1._id, classroom: room101._id, day: 'Wednesday', startTime: '09:30', endTime: '10:30' },
      { course: cs202._id, teacher: teacher2._id, classroom: room102._id, day: 'Thursday', startTime: '14:00', endTime: '15:00' },
    ]);

    // 5. Create Attendance Sessions (Aarav gets 50% in CS101 to trigger <75% Low Attendance Alert)
    const daysAgo = (n) => {
      const d = new Date();
      d.setUTCHours(0, 0, 0, 0);
      d.setUTCDate(d.getUTCDate() - n);
      return d;
    };

    await Attendance.create([
      {
        course: cs101._id,
        timetableSlot: slot1._id,
        sessionDate: daysAgo(14),
        markedBy: teacher1._id,
        records: [
          { student: student1._id, status: 'Present' },
          { student: student2._id, status: 'Present' },
          { student: student3._id, status: 'Present' },
          { student: student4._id, status: 'Absent' },
          { student: student5._id, status: 'Present' },
        ],
      },
      {
        course: cs101._id,
        timetableSlot: slot4._id,
        sessionDate: daysAgo(12),
        markedBy: teacher1._id,
        records: [
          { student: student1._id, status: 'Absent' },
          { student: student2._id, status: 'Present' },
          { student: student3._id, status: 'Present' },
          { student: student4._id, status: 'Present' },
          { student: student5._id, status: 'Absent' },
        ],
      },
      {
        course: cs101._id,
        timetableSlot: slot1._id,
        sessionDate: daysAgo(7),
        markedBy: teacher1._id,
        records: [
          { student: student1._id, status: 'Absent' },
          { student: student2._id, status: 'Present' },
          { student: student3._id, status: 'Absent' },
          { student: student4._id, status: 'Present' },
          { student: student5._id, status: 'Present' },
        ],
      },
      {
        course: cs101._id,
        timetableSlot: slot4._id,
        sessionDate: daysAgo(5),
        markedBy: teacher1._id,
        records: [
          { student: student1._id, status: 'Present' },
          { student: student2._id, status: 'Present' },
          { student: student3._id, status: 'Present' },
          { student: student4._id, status: 'Present' },
          { student: student5._id, status: 'Present' },
        ],
      },
      {
        course: cs202._id,
        timetableSlot: slot2._id,
        sessionDate: daysAgo(10),
        markedBy: teacher2._id,
        records: [
          { student: student1._id, status: 'Present' },
          { student: student2._id, status: 'Present' },
          { student: student3._id, status: 'Present' },
          { student: student4._id, status: 'Absent' },
        ],
      },
      {
        course: cs202._id,
        timetableSlot: slot5._id,
        sessionDate: daysAgo(3),
        markedBy: teacher2._id,
        records: [
          { student: student1._id, status: 'Present' },
          { student: student2._id, status: 'Present' },
          { student: student3._id, status: 'Absent' },
          { student: student4._id, status: 'Present' },
        ],
      },
    ]);

    // 6. Create Announcements (General + Course-specific)
    await Announcement.create([
      {
        title: 'Welcome to the New Academic Semester',
        message: 'All students are advised to check their updated timetable and maintain at least 75% attendance in every course.',
        postedBy: admin._id,
        course: null,
      },
      {
        title: 'CS101 Mid-Sem Syllabus Update',
        message: 'Mid-semester examination will cover Arrays, Linked Lists, Stacks, Queues, and Binary Trees.',
        postedBy: teacher1._id,
        course: cs101._id,
      },
      {
        title: 'CS202 Lab Submission Reminder',
        message: 'Please bring your ER diagrams and normalized schema tables to Thursday’s lab session.',
        postedBy: teacher2._id,
        course: cs202._id,
      },
    ]);

    // 7. Create Assignments
    const daysFromNow = (n) => {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() + n);
      return d;
    };

    await Assignment.create([
      {
        course: cs101._id,
        title: 'Assignment 1: Binary Search Tree Implementation',
        description: 'Implement BST insertion, deletion, and inorder traversal in C++ or Java and upload a PDF report.',
        dueDate: daysFromNow(7),
        maxMarks: 20,
        createdBy: teacher1._id,
        submissions: [],
      },
      {
        course: cs202._id,
        title: 'Assignment 1: University Schema Normalization',
        description: 'Normalize the given unnormalized university table up to BCNF and submit as DOCX or PDF.',
        dueDate: daysFromNow(5),
        maxMarks: 25,
        createdBy: teacher2._id,
        submissions: [],
      },
    ]);

    // 8. Create Exam Results (1 published, 1 draft)
    await Result.create([
      {
        course: cs101._id,
        examName: 'Mid-Semester Exam',
        maxMarks: 50,
        published: true,
        createdBy: teacher1._id,
        entries: [
          { student: student1._id, marks: 41 },
          { student: student2._id, marks: 46 },
          { student: student3._id, marks: 38 },
          { student: student4._id, marks: 44 },
          { student: student5._id, marks: 35 },
        ],
      },
      {
        course: cs202._id,
        examName: 'Internal Quiz 1',
        maxMarks: 20,
        published: false,
        createdBy: teacher2._id,
        entries: [
          { student: student1._id, marks: 17 },
          { student: student2._id, marks: 19 },
          { student: student3._id, marks: 15 },
          { student: student4._id, marks: 16 },
        ],
      },
    ]);

    // 9. Create Extra Classroom Booking
    await Booking.create([
      {
        course: cs101._id,
        teacher: teacher1._id,
        classroom: aud01._id,
        date: daysFromNow(3),
        startTime: '15:30',
        endTime: '16:30',
      },
    ]);

    console.log('\nSeed completed successfully!');
    console.log('Demo Credentials (Password for all: Password@123):');
    console.log('  Admin:           admin@scms.edu');
    console.log('  Teacher (Appr.): rajesh.sharma@scms.edu / priya.sen@scms.edu');
    console.log('  Teacher (Pend.): amitava.das@scms.edu');
    console.log('  Student (<75%):  aarav.mukherjee@scms.edu (50% in CS101)');
    console.log('  Student (100%):  sneha.chatterjee@scms.edu');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
};

seedDatabase();
