pub const FILE_DESCRIPTOR_SET: &[u8] =
    tonic::include_file_descriptor_set!("dkamail_descriptor");

pub mod dkamail {
    pub mod attachments {
        tonic::include_proto!("dkamail.attachments");
    }
    pub mod auth {
        tonic::include_proto!("dkamail.auth");
    }
    pub mod contacts {
        tonic::include_proto!("dkamail.contacts");
    }
    pub mod domains {
        tonic::include_proto!("dkamail.domains");
    }
    pub mod mailboxes {
        tonic::include_proto!("dkamail.mailboxes");
    }
    pub mod messages {
        tonic::include_proto!("dkamail.messages");
    }
    pub mod queue {
        tonic::include_proto!("dkamail.queue");
    }
    pub mod rbac {
        pub mod roles {
            tonic::include_proto!("dkamail.rbac.roles");
        }
        pub mod permissions {
            tonic::include_proto!("dkamail.rbac.permissions");
        }
    }
}
