import React, { useState, useEffect } from 'react';
import './LiveMonitoring.css';

function LiveMonitoring() {
  const [streams, setStreams] = useState([]);
  const [selectedStream, setSelectedStream] = useState(null);

  useEffect(() => {
    fetchStreams();
  }, []);

  const fetchStreams = async () => {
    try {
      const response = await fetch('/api/streaming/');
      const data = await response.json();
      setStreams(data || []);
    } catch (error) {
      console.error('Error fetching streams:', error);
    }
  };

  return (
    <div className='live-monitoring'>
      <div className='page-header'>
        <h1>Live Monitoring</h1>
        <p>Monitor live streams from dashcams and bodycams</p>
      </div>
      <div className='streams-grid'>
        {streams.map((stream) => (
          <div key={stream.id} className='stream-card' onClick={() => setSelectedStream(stream)}>
            <div className='stream-preview'>
              <video src={`/api/streaming/${selectedStream.id}/manifest`} muted autoPlay loop className='stream-video' />
            </div>
            <div className='stream-info'>
              <h3>Officer {stream.officer_id}</h3>
              <p>Live Stream - Device {stream.device_id}</p>
              <span className='stream-status live'>{stream.status}</span>
            </div>
          </div>
        ))}
      </div>
      {selectedStream && (
        <div className='stream-modal' onClick={() => setSelectedStream(null)}>
          <div className='modal-content' onClick={(e) => e.stopPropagation()}>
            <div className='modal-header'>
              <h2>Officer {selectedStream.officer_id} - Live Stream</h2>
              <button className='close-btn' onClick={() => setSelectedStream(null)}>×</button>
            </div>
            <div className='modal-body'>
              <video src={`/api/streaming/${selectedStream.id}/manifest`} controls autoPlay className='full-stream-video' />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LiveMonitoring;
