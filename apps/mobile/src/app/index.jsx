import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Index() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>🚀 Create Anything</Text>
          <Text style={styles.subtitle}>Mobile App</Text>
        </View>
        
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Welcome!</Text>
          <Text style={styles.cardText}>
            This is your mobile app running in web mode. 
            You can start building your app by editing the files in src/app/
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>📱 Features</Text>
          <Text style={styles.cardText}>• Cross-platform (iOS, Android, Web)</Text>
          <Text style={styles.cardText}>• Expo Router for navigation</Text>
          <Text style={styles.cardText}>• React Native components</Text>
          <Text style={styles.cardText}>• Hot reload enabled</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>🛠️ Getting Started</Text>
          <Text style={styles.cardText}>
            Edit src/app/index.jsx to modify this page.
            Create new files in src/app/ to add more screens.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
    paddingTop: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    marginTop: 5,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  cardText: {
    fontSize: 16,
    color: '#555',
    lineHeight: 24,
  },
});