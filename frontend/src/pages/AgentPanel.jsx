/**
 * Restricted agent workspace for updating parcel delivery statuses.
 */
function AgentPanel() {
  return (
    <section className="page-container">
      <div className="page-header">
        <h1 className="page-title">Agent Panel</h1>
        <p className="page-subtitle">
          Manage parcel transit checkpoints and delivery status updates.
        </p>
      </div>

      <div className="card empty-state">
        <h2>Parcel Status Updates</h2>
        <p>
          Agent status update controls (booked, in-transit, out-for-delivery,
          delivered, cancelled) will be integrated here in upcoming tasks.
        </p>
      </div>
    </section>
  );
}

export default AgentPanel;
