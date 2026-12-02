import styles from "./ProgressTracker.module.css";

export default function ProgressTracker() {
    return (
        <div
            id="scroll-indicator"
            className={`${styles.tracker} print:hidden`}
        />
    );
}
