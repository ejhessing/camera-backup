import React from 'react';
import {View, Text, StyleSheet, ViewStyle} from 'react-native';

interface StatusBadgeProps {
  status: 'success' | 'error' | 'warning' | 'info' | 'pending';
  label: string;
  style?: ViewStyle;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({status, label, style}) => {
  const getStatusColor = () => {
    switch (status) {
      case 'success':
        return '#28a745';
      case 'error':
        return '#dc3545';
      case 'warning':
        return '#ffc107';
      case 'info':
        return '#17a2b8';
      case 'pending':
        return '#6c757d';
      default:
        return '#6c757d';
    }
  };

  return (
    <View style={[styles.badge, {backgroundColor: getStatusColor()}, style]}>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  label: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
});
