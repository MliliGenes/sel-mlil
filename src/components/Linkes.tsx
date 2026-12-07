import { FaGithub, FaLinkedin, FaCodepen, FaInstagram } from "react-icons/fa";

const Links = () => {
    return (
        <div className="flex items-center gap-6 pl-2">
            <a
                href="https://github.com/mliligenes"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white-600 hover:text-white transition"
            >
                <FaGithub className="w-7 h-7" />
            </a>
            <a
                href="https://www.linkedin.com/in/saad-el-mlili-97616b273"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white-600 hover:text-white transition"
            >
                <FaLinkedin className="w-7 h-7" />
            </a>
            <a
                href="https://codepen.io/sel-mlil"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white-600 hover:text-white transition"
            >
                <FaCodepen className="w-7 h-7" />
            </a>
            <a
                href="https://instagram.com/elmlili_saad"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white-600 hover:text-white transition"
            >
                <FaInstagram className="w-7 h-7" />
            </a>
        </div>
    );
};

export default Links;