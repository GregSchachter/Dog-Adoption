const request = require("supertest");
const app = require("../app");
const connectToDb = require("../db");
const User = require("../models/User");
const Dog = require("../models/Dog");

beforeAll(async () => {
  await connectToDb();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Dog.deleteMany({});

  const userRes = await request(app).post("/signup").send({
    username: "test",
    password: "test",
  });

  const dog = await Dog.create({
    name: "dog1",
    description: "description",
    adopted: false,
    registered_by: userRes.body.user,
  });

  global.testDogId = dog._id;
});

describe("First Test", () => {
  it("should return Login Page", async () => {
    const res = await request(app).get("/login");
    expect(res.status).toBe(200);
  });

  it("should register a user and redirect to /dogs", async () => {
    const agent = request.agent(app);

    const res = await agent.post("/signup").send({
      username: "testuser",
      password: "password",
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();

    const dogsPage = await agent.get("/dogs");
    expect(dogsPage.status).toBe(200);
  });

  it("should login a user and redirect to /dogs", async () => {
    const agent = request.agent(app);

    const res = await agent.post("/login").send({
      username: "test",
      password: "test",
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();

    const dogsPage = await agent.get("/dogs");
    expect(dogsPage.status).toBe(200);
  });

  it("should login a user and load the profile page", async () => {
    const agent = request.agent(app);

    const res = await agent.post("/login").send({
      username: "test",
      password: "test",
    });

    const userId = res.body.user._id;

    const userPage = await agent.get(`/${userId}`);
    expect(userPage.status).toBe(200);
  });

  it("should login a user and load the register page", async () => {
    const agent = request.agent(app);

    const res = await agent.post("/login").send({
      username: "test",
      password: "test",
    });

    const registerPage = await agent.get("/register");
    expect(registerPage.status).toBe(200);
    expect(registerPage.text).toContain("button");
    expect(registerPage.text).toContain("Register for Adoption");
  });

  it("should register dog", async () => {
    const agent = request.agent(app);

    const loginRes = await agent.post("/login").send({
      username: "test",
      password: "test",
    });

    const regRes = await agent.post("/register").send({
      name: "testdog",
      description: "test desc",
      adopted: false,
      registered_by: loginRes.body.user,
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.dog).toBeDefined();
  });

  it("should adopt dog", async () => {
    const agent = request.agent(app);

    const res = await agent.post("/signup").send({
      username: "testuser",
      password: "password",
    });

    const adoptRes = await agent.patch("/dogs").send({ dog: global.testDogId });
    expect(adoptRes.status).toBe(201);
    expect(adoptRes.body.updatedDog).toBeDefined();
  });
});
