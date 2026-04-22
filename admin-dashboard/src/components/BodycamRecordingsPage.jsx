import React, { useEffect, useState } from 'react';
import { streamingApi } from '../services/api';
import { createStreamManifestUrl, revokeStreamManifestUrl } from '../services/streamManifest';
import './MediaMonitoring.css';

function BodycamPlayer({ streamId }) {
  const [manifestUrl, setManifestUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    let activeUrl = '';

    async function loadManifest() {
      try {
        setError('');
        const url = await createStreamManifestUrl(streamId);
        if (!isMounted) {
          revokeStreamManifestUrl(url);
          return;
        }

        setManifestUrl((previousUrl) => {
          revokeStreamManifestUrl(previousUrl);
          return url;
        });
        activeUrl = url;
      } catch (loadError) {
        if (isMounted) {
          setError(loadError?.response?.data?.error || 'Unable to load this recording.');
        }
      }
    }

    if (streamId) {
      loadManifest();
    }

    return () => {
      isMounted = false;
      revokeStreamManifestUrl(activeUrl);
    };
  }, [streamId]);

  if (error) {
    return <div className="stream-player-fallback media-video">{error}</div>;
  }

  if (!manifestUrl) {
    return <div className="stream-player-fallback media-video">Preparing recording...</div>;
  }

  return <video src={manifestUrl} controls className="media-video" playsInline />;
}

function BodycamRecordingsPage() {
  const [recordings, setRecordings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function fetchRecordings() {
      try {
        const response = await streamingApi.list({ status: 'completed', includeCompleted: true });
        if (!isMounted) return;
        setRecordings(Array.isArray(response.data) ? response.data : []);
        setError('');
      } catch (fetchError) {
        if (isMounted) {
          setError(fetchError?.response?.data?.error || 'Unable to fetch bodycam recordings.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchRecordings();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="media-page">
      <div className="page-header">
        <h1>Bodycam Recordings</h1>
        <p>Review completed Raspberry Pi bodycam sessions captured by officers in the field.</p>
      </div>

      {error && <div className="media-alert media-alert-error">{error}</div>}

      {loading ? (
        <div className="media-empty">Loading bodycam recordings...</div>
      ) : recordings.length === 0 ? (
        <div className="media-empty">No completed bodycam sessions are available yet.</div>
      ) : (
        <div className="recordings-list">
          {recordings.map((recording) => (
            <article key={recording.id} className="recording-item">
              <div className="recording-header">
                <div>
                  <h3>{recording.device_id || 'Unregistered bodycam'}</h3>
                  <p>
                    Officer {recording.officer_id} - Started{' '}
                    {recording.started_at ? new Date(recording.started_at).toLocaleString() : 'n/a'}
                  </p>
                </div>
                <span className={`media-status media-status-${recording.status}`}>{recording.status}</span>
              </div>
              <BodycamPlayer streamId={recording.id} />
              <p className="recording-notes">{recording.notes || 'No notes were attached to this recording.'}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default BodycamRecordingsPage;
