const messageFormatTypes ={
    TEXT: 'text',
    IMAGE: 'image',
    VIDEO: 'video',
    DOCUMENT: 'document',
    AUDIO: 'audio',
    LOCATION: 'location',
    CONTACTS: 'contacts',
    POLL: 'poll',
    UNSUPPORTED: 'unsupported',

}

const sendMessageTypes ={
    notification: 'notification',
    paymentReminder : "payment reminder",
    paymentConfirmation: "payment confirmation",
    payment: "payment",
    classReminder: "class reminder",
    demoReminder: "demo reminder",
    homeworkReminder: "homework reminder",
    homeworkSubmission: "homework submission" 
}

export default {...messageFormatTypes, ...sendMessageTypes}