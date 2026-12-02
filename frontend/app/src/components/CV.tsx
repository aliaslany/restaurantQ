import React from "react";
import {
  Box,
  Heading,
  Text,
  VStack,
  HStack,
  Badge,
  Divider,
  Icon,
  Image
} from "@chakra-ui/react";
import { FaEnvelope, FaPhone, FaLinkedin, FaGithub } from "react-icons/fa";

const CV = () => {
  return (
      <Box 
       style={{ textAlign: 'center' }}
        maxWidth="800px" 
        margin="0 auto" 
        padding="20px" 
        p={5} 
        shadow="md" 
        background="linear-gradient(rgba(4, 12, 29, 0.75),rgba(2, 7, 44, 0.86), rgba(3, 0, 17, 0.85))" 
        borderWidth="1px" 
        flex="1" 
        borderRadius="md" 
        width="full" 
        mt={5} 
        dir="ltr" // Ensure the content is left-to-right
      >
        {/* Header */}
        <Box display="flex" justifyContent="center" marginBottom="20px">
          <Image
            src="/images/20230406_221632.jpg" // Path to your image in the public folder
            alt="Ali"
            borderRadius="full"
            boxSize="150px"
            border="2px solid #ccc"
          />
        </Box>
        <VStack spacing={3} align="center">
          <Heading as="h1">Ali Aslani Katooli</Heading>
          <Text fontSize="lg" color="gray.600">
            Master's Student in Information Technology
          </Text>
          <HStack spacing={4}>
            <HStack>
              <Icon as={FaEnvelope} />
              <Text>
                <a href="mailto:a77aslani@gmail.com">a77aslani@gmail.com</a>
              </Text>
            </HStack>
            <HStack>
              <Icon as={FaPhone} />
              <Text>09376417998</Text>
            </HStack>
            <HStack>
              <Icon as={FaLinkedin} />
              <Text>
                <a
                  href="https://www.linkedin.com/in/aliaslanik/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LinkedIn Profile
                </a>
              </Text>
            </HStack>
            <HStack>
              <Icon as={FaGithub} />
              <Text>
                <a
                  href="https://www.github.com/aliaslany"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub Profile
                </a>
              </Text>
            </HStack>
          </HStack>
        </VStack>

        <Divider marginY="20px" />

        {/* Professional Summary */}
        <Box>
          <Heading as="h2" size="md" marginBottom="10px"  style={{direction:'ltr', textAlign: 'left' }}>
            Professional Summary
          </Heading>
          <Text    style={{direction:'ltr', textAlign: 'left' }}>
            A master's student in Information Technology at Amirkabir University
            of Technology with over two years of professional experience. Skilled
            in software development, e-commerce planning, and technology-driven
            projects. Passionate about learning and contributing to innovative
            solutions in IT and software engineering.
          </Text>
        </Box>

        <Divider marginY="20px" />

        {/* Skills */}
        <Box>
          <Heading as="h2" size="md" marginBottom="10px"  style={{direction:'ltr', textAlign: 'left' }}>
            Skills
          </Heading>
          <HStack wrap="wrap" spacing={3}  style={{direction:'ltr', textAlign: 'left' }}>
            {[
              "Microsoft Word",
              "Excel",
              "Proteus",
              "Visual Studio",
              "SQL Server",
              "C#",
              "Wireshark",
              "Crystal Reports",
              "CodeVision",
            ].map((skill) => (
              <Badge key={skill} colorScheme="blue" fontSize="0.9em">
                {skill}
              </Badge>
            ))}
            {[
              "Entity Framework",
              "Power BI",
              "Stimulsoft Report",
              "ASP.Net",
              "JavaScript",
              "C",
              "Adobe Illustrator",
              "Photoshop",
              "MATLAB",
            ].map((skill) => (
              <Badge key={skill} colorScheme="green" fontSize="0.9em">
                {skill}
              </Badge>
            ))}
            {[
              "Python",
              "Android Development",
              "HTML & CSS",
              "React",
              "Weka",
              "Linux",
            ].map((skill) => (
              <Badge key={skill} colorScheme="purple" fontSize="0.9em">
                {skill}
              </Badge>
            ))}
          </HStack>
        </Box>

        <Divider marginY="20px" />

        {/* Work Experience */}
        <Box >
          <Heading as="h2" size="md" marginBottom="10px"  style={{direction:'ltr', textAlign: 'left' }}>
            Work Experience
          </Heading>
          <Box marginBottom="15px">
            <Text fontWeight="bold"  style={{direction:'ltr', textAlign: 'left' }}>E-Commerce Planner</Text>
            <Text fontSize="sm" color="gray.600"  style={{direction:'ltr', textAlign: 'left' }}>
              Pejvakrayan Iran, Tehran | April 2023 – May 2024
            </Text>
            <Text  style={{direction:'ltr', textAlign: 'left' }}>
              Planned and executed e-commerce strategies for business growth.
            </Text>
          </Box>
          <Box>
            <Text fontWeight="bold"  style={{direction:'ltr', textAlign: 'left' }}>C# Developer</Text>
            <Text fontSize="sm" color="gray.600"  style={{direction:'ltr', textAlign: 'left' }}>
              Hesab Rayan Pars, Tehran | May 2022 – December 2023
            </Text>
            <Text  style={{direction:'ltr', textAlign: 'left' }}>
              Developed applications using C# and integrated advanced reporting
              features.
            </Text>
          </Box>
        </Box>

        <Divider marginY="20px" />

        {/* Education */}
        <Box>
          <Heading as="h2" size="md" marginBottom="10px" style={{direction:'ltr', textAlign: 'left' }}>
            Education
          </Heading>
          <Box marginBottom="15px">
            <Text fontWeight="bold"  style={{direction:'ltr', textAlign: 'left' }}>Master's Degree in Information Technology</Text>
            <Text fontSize="sm" color="gray.600"  style={{direction:'ltr', textAlign: 'left' }}>
              Amirkabir University of Technology, Tehran | 2021 – Present
            </Text>
          </Box>
          <Box>
            <Text fontWeight="bold" style={{direction:'ltr', textAlign: 'left' }}>Bachelor's Degree in Computer Engineering</Text>
            <Text fontSize="sm" color="gray.600" style={{direction:'ltr', textAlign: 'left' }}>
              Golestan University | 2017 – 2021
            </Text>
          </Box>
        </Box>

        <Divider marginY="20px" />

        {/* Training Courses */}
        <Box>
          <Heading as="h2" size="md" marginBottom="10px"  style={{direction:'ltr', textAlign: 'left' }}>
            Training Courses
          </Heading>
          <Box>
            <Text style={{direction:'ltr', textAlign: 'left' }}>AVR Microcontrollers Specialist (6 months), 2019</Text>
          </Box>
        </Box>

        <Divider marginY="20px" />

        {/* Languages */}
        <Box>
          <Heading as="h2" size="md" marginBottom="10px"  style={{direction:'ltr', textAlign: 'left' }}>
            Languages
          </Heading>
          <Text  style={{direction:'ltr', textAlign: 'left' }}>English: Upper Intermediate</Text>
        </Box>

        <Divider marginY="20px" />

        {/* Projects */}
        <Box>
          <Heading as="h2" size="md" marginBottom="10px"  style={{direction:'ltr', textAlign: 'left' }}>
            Projects
          </Heading>
          <Box marginBottom="15px">
            <Text fontWeight="bold"  style={{direction:'ltr', textAlign: 'left' }}>Hyper Cube 3D Printer Design</Text>
            <Text fontSize="sm" color="gray.600"  style={{direction:'ltr', textAlign: 'left' }}>
              2020
            </Text>
          </Box>
          <Box>
            <Text fontWeight="bold"  style={{direction:'ltr', textAlign: 'left' }}>
              Prioritization and Investigation of Internal Relationships Between
              Quality Indicators of Electronic Services in Justice
            </Text>
            <Text fontSize="sm" color="gray.600"  style={{direction:'ltr', textAlign: 'left' }}>
              2017
            </Text>
          </Box>
        </Box>
      </Box> 
  );
};

export default CV;
