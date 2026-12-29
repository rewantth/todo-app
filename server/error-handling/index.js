module.exports = (app) => {
  app.use((req, res, next) => {
    // this middleware runs whenever requested page is not available
    res.status(404).json({ message: "This route does not exist" });
  });

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    // body-parser marks bad or oversized request bodies with a 4xx status
    if (err.status >= 400 && err.status < 500) {
      return res.status(err.status).json({ message: "Invalid request" });
    }

    console.error("ERROR", req.method, req.path, err);
    res.status(500).json({ message: "Internal server error. Check the server console" });
  });
};
