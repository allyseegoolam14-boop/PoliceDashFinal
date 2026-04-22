import React, { useState, useEffect } from "react";
import "./Bodycam.css";

function Bodycam() {
  const [recordings, setRecordings] = useState([]);

  useEffect(() => {
    fetchRecordings();
  }, []);

  const fetchRecordings = async () => {
    try {
      const response = await fetch("/api/recordings/bodycam");
      const data = await response.json();
      setRecordings(data.recordings || []);
    } catch (error) {
      console.error("Error fetching recordings:", error);
    }
  };

  return (
    <div className="bodycam">
      <div className="page-header">
        <h1>Bodycam Recordings</h1>
        <p>View and manage bodycam footage from Raspberry Pi devices</p>
      </div>
      <div className="recordings-list">
        {recordings.map((recording) => (
          <div key={recording.id} className="recording-item">
            <h3>{recording.title}</h3>
            <p>{recording.date} - {recording.officer} - {recording.device}</p>
            <video src={recording.url} controls className="recording-video" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default Bodycam;
